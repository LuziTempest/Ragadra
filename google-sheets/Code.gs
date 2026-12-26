/**
 * Ragadra - penghubung Google Sheets.
 * Tempel seluruh isi file ini di Ekstensi > Apps Script pada spreadsheet kosong,
 * lalu jalankan fungsi "siapkan". Langkah lengkap ada di README.md.
 */
var VERSI = 3;
var HARIAN = 'Harian', RINGKASAN = 'Ringkasan', JADWAL = 'Jadwal', DASBOR = 'Dasbor', SETELAN = 'Setelan';
var KOLOM_HARIAN = ['Selesai', 'Latihan', 'Target', 'Tanggal', 'Jenis', 'Tingkat', 'Menit aerobik', 'Kunci'];
var KOLOM_RINGKASAN = ['Tanggal', 'Jenis', 'Selesai', 'Total', 'Persen', 'Dihitung', 'Rasa', 'Alasan istirahat', 'Catatan', 'Menit aerobik', 'Diperbarui', 'Kunci'];
var KOLOM_JADWAL = ['Hari', 'Tanggal', 'Jenis', 'Isi latihan'];
var NAMA_JENIS = { rumahan: 'Workout rumahan', kalistenik: 'Kalistenik', jogging: 'Jogging', boxing: 'Shadow boxing', pemulihan: 'Pemulihan aktif', istirahat: 'Istirahat' };
var EMAS = '#CA8A04', UNGU = '#581C87', KULIT = '#2C1A10', PERKAMEN = '#F5E6D3';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Ragadra')
    .addItem('Rapikan ulang lembar', 'siapkan')
    .addItem('Lihat kode rahasia', 'lihatKode')
    .addToUi();
}

function lihatKode() {
  SpreadsheetApp.getUi().alert('SHEETS_SECRET', kode_(), SpreadsheetApp.getUi().ButtonSet.OK);
}

/** Jalankan sekali. Aman diulang: data lama tidak dihapus. */
function siapkan() {
  siapkanDi_(SpreadsheetApp.getActiveSpreadsheet());
  pengguna_();
  // Dipanggil di sini supaya izin mengirim email diminta sekarang, bukan saat orang pertama mendaftar.
  Logger.log('Sisa jatah email hari ini: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Selesai. SHEETS_SECRET kamu: ' + kode_());
}

function siapkanDi_(ss) {
  var h = lembar_(ss, HARIAN, KOLOM_HARIAN), r = lembar_(ss, RINGKASAN, KOLOM_RINGKASAN);
  var j = lembar_(ss, JADWAL, KOLOM_JADWAL), d = lembar_(ss, DASBOR, null), p = lembar_(ss, SETELAN, ['Nama', 'Isi (jangan diubah)']);

  h.getRange('B2:E').setNumberFormat('@');
  h.getRange('H2:H').setNumberFormat('@');
  h.setColumnWidth(1, 70); h.setColumnWidth(2, 250); h.setColumnWidth(3, 230); h.setColumnWidth(4, 170); h.setColumnWidth(5, 140);
  h.hideColumns(8);
  h.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$A2=TRUE').setBackground('#F6E7C1').setFontColor('#6A5138').setStrikethrough(true).setRanges([h.getRange('B2:G')]).build()
  ]);
  if (h.getLastRow() > 1) centang_(h, 2, h.getLastRow() - 1);

  r.getRange('A2:B').setNumberFormat('@');
  r.getRange('E2:E').setNumberFormat('0%');
  r.getRange('F2:I').setNumberFormat('@');
  r.getRange('L2:L').setNumberFormat('@');
  r.setColumnWidth(1, 170); r.setColumnWidth(2, 140); r.setColumnWidth(9, 260);
  r.hideColumns(11, 2);
  r.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Latihan').setBackground('#F6E7C1').setRanges([r.getRange('F2:F')]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Istirahat').setBackground('#E9DFF0').setRanges([r.getRange('F2:F')]).build()
  ]);

  j.getRange('A2:D').setNumberFormat('@');
  j.setColumnWidth(2, 160); j.setColumnWidth(3, 150); j.setColumnWidth(4, 620);
  j.getRange('D2:D').setWrap(true);

  p.getRange('B2:B').setNumberFormat('@');
  p.hideSheet();
  rekap_(ss);
  grafik_(d);
  ss.setActiveSheet(h);
}

function lembar_(ss, nama, kolom) {
  var s = ss.getSheetByName(nama) || ss.insertSheet(nama);
  if (kolom) {
    s.getRange(1, 1, 1, kolom.length).setValues([kolom]).setFontWeight('bold').setBackground(KULIT).setFontColor(PERKAMEN);
    s.setFrozenRows(1);
  }
  return s;
}

function kode_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('SECRET');
  if (!k) {
    k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    p.setProperty('SECRET', k);
  }
  return k;
}

function grafik_(d) {
  d.getCharts().forEach(function (c) { d.removeChart(c); });
  d.insertChart(d.newChart().asColumnChart().addRange(d.getRange('A6:C18')).setNumHeaders(1).setStacked()
    .setOption('title', 'Hari yang dihitung per minggu').setOption('colors', [EMAS, UNGU])
    .setOption('vAxis', { minValue: 0, maxValue: 7 }).setOption('width', 620).setOption('height', 300).setPosition(1, 7, 0, 0).build());
  d.insertChart(d.newChart().asColumnChart().addRange(d.getRange('A6:A18')).addRange(d.getRange('D6:D18')).setNumHeaders(1)
    .setOption('title', 'Menit aerobik per minggu (target WHO 150)').setOption('colors', [EMAS])
    .setOption('legend', { position: 'none' }).setOption('width', 620).setOption('height', 300).setPosition(17, 7, 0, 0).build());
}

/* ---------- Dipanggil aplikasi web ---------- */
function doGet() {
  return json_({ ok: true, app: 'hidup-sehat' });
}

function doPost(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false, error: 'format' }); }
  if (!b || typeof b.secret !== 'string' || b.secret !== kode_()) return json_({ ok: false, error: 'secret' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'sibuk' });
  try {
    BACAAN = {};
    if (b.aksi) return json_(akun_(b));
    var ss = b.uid && b.uid !== 'pemilik' ? milik_(b) : SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return json_({ ok: false, error: 'akses' });
    if (!ss.getSheetByName(HARIAN) || !ss.getSheetByName(DASBOR)) siapkanDi_(ss);
    var days = b.days || [];
    if (days.length || b.plan) simpan_(ss, days, b.plan);
    if (b.week) kalauBerubah_(ss, 'jadwal', b.week, function () { jadwal_(ss, b.week); });
    if (b.settings) setelan_(ss, b.settings);
    if (days.length) rekap_(ss);
    if (b.rpg) kalauBerubah_(ss, 'rpg', b.rpg, function () { rpg_(ss, b.rpg); });
    SpreadsheetApp.flush();
    // Hanya bulan yang berbeda dari milik aplikasi yang dikirim balik.
    var bulan = {}, sidik = {}, punya = b.sidik || {}, kirim = [];
    ambil_(ss).forEach(function (d) { var m = d.date.slice(0, 7); (bulan[m] = bulan[m] || []).push(d); });
    Object.keys(bulan).forEach(function (m) {
      sidik[m] = sidik_(JSON.stringify(bulan[m]));
      if (sidik[m] !== punya[m]) kirim = kirim.concat(bulan[m]);
    });
    return json_({ ok: true, versi: VERSI, days: kirim, sidik: sidik, settings: setelan_(ss) });
  } catch (x) {
    return json_({ ok: false, error: 'skrip', detail: String(x && x.message || x) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Akun: PIN per orang, email diverifikasi ---------- */
var PENGGUNA = 'Pengguna';
var KOLOM_PENGGUNA = ['ID', 'Email', 'Nama', 'Sidik PIN', 'Spreadsheet', 'Dibuat', 'Terakhir masuk', 'Status'];
var MAKS_ANGGOTA = 25, MAKS_EMAIL_SEHARI = 40;

function pengguna_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(PENGGUNA);
  if (!s) {
    s = lembar_(ss, PENGGUNA, KOLOM_PENGGUNA);
    s.getRange('A2:H').setNumberFormat('@');
    s.hideSheet();
  }
  return s;
}
function daftarPengguna_() {
  return isi_(pengguna_(), KOLOM_PENGGUNA).map(function (x, i) {
    return { baris: i + 2, id: String(x[0]), email: String(x[1]), nama: String(x[2]), sidik: String(x[3]), sheet: String(x[4]), dibuat: String(x[5]), terakhir: String(x[6]), aktif: x[7] === 'aktif' };
  }).filter(function (u) { return u.id; });
}
function cari_(f) { return daftarPengguna_().filter(f)[0] || null; }
function kini_() { return Utilities.formatDate(new Date(), SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm'); }
function dibuka_() { return PropertiesService.getScriptProperties().getProperty('PENDAFTARAN') !== 'tutup'; }

/** Menaikkan hitungan yang hilang sendiri setelah sekian detik. */
function hitung_(kunci, detik) {
  var c = CacheService.getScriptCache(), n = Number(c.get(kunci) || 0) + 1;
  c.put(kunci, String(n), detik);
  return n;
}

function akun_(b) {
  var c = CacheService.getScriptCache(), ip = String(b.ip || '-').slice(0, 64);
  var email = String(b.email || '').toLowerCase().slice(0, 100), u;

  if (b.aksi === 'masuk') {
    // Lima kali salah dari alamat yang sama: terkunci 15 menit.
    if (Number(c.get('salah:' + ip) || 0) >= 5) return { ok: true, versi: VERSI, hasil: 'terkunci' };
    if (b.pemilik === true) { c.remove('salah:' + ip); return { ok: true, versi: VERSI, hasil: 'masuk', akun: { id: 'pemilik', nama: '', email: '', kv: '' } }; }
    u = b.sidik && cari_(function (x) { return x.sidik === b.sidik; });
    if (!u) return { ok: true, versi: VERSI, hasil: hitung_('salah:' + ip, 900) >= 5 ? 'terkunci' : 'salah' };
    if (!u.aktif) return { ok: true, versi: VERSI, hasil: 'blokir' };
    c.remove('salah:' + ip);
    pengguna_().getRange(u.baris, 7).setValue(kini_());
    return { ok: true, versi: VERSI, hasil: 'masuk', akun: kartu_(u) };
  }

  if (b.aksi === 'kirim') {
    u = cari_(function (x) { return x.email === email; });
    if (!u && !dibuka_()) return { ok: true, versi: VERSI, hasil: 'tutup' };
    if (!u && daftarPengguna_().length >= MAKS_ANGGOTA) return { ok: true, versi: VERSI, hasil: 'penuh' };
    if (c.get('jeda:' + email)) return { ok: true, versi: VERSI, hasil: 'jeda' };
    var hari = Utilities.formatDate(new Date(), 'UTC', 'yyyyMMdd');
    if (hitung_('kirimip:' + ip, 3600) > 6 || hitung_('kirimem:' + email, 21600) > 5) return { ok: true, versi: VERSI, hasil: 'sering' };
    if (hitungHarian_(hari) > MAKS_EMAIL_SEHARI || MailApp.getRemainingDailyQuota() < 3) return { ok: true, versi: VERSI, hasil: 'jatah' };
    var kode = ('000000' + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000).slice(-6);
    c.put('otp:' + email, kode, 600);
    c.remove('otpn:' + email);
    c.put('jeda:' + email, '1', 60);
    MailApp.sendEmail({
      to: email, name: 'Ragadra', subject: 'Kode verifikasi Ragadra: ' + kode,
      body: 'Kode verifikasi Ragadra kamu: ' + kode + '\n\nBerlaku 10 menit. Jangan berikan kode ini ke siapa pun.\nKalau kamu tidak memintanya, abaikan saja email ini.'
    });
    return { ok: true, versi: VERSI, hasil: 'terkirim' };
  }

  if (b.aksi === 'cek') {
    var benar = c.get('otp:' + email);
    if (!benar) return { ok: true, versi: VERSI, hasil: 'kedaluwarsa' };
    if (String(b.kode) !== benar) {
      if (hitung_('otpn:' + email, 600) >= 5) { c.remove('otp:' + email); return { ok: true, versi: VERSI, hasil: 'kedaluwarsa' }; }
      return { ok: true, versi: VERSI, hasil: 'salah' };
    }
    c.remove('otp:' + email);
    u = cari_(function (x) { return x.email === email; });
    if (u && !u.aktif) return { ok: true, versi: VERSI, hasil: 'blokir' };
    var s = pengguna_();
    if (u) {
      // PIN baru untuk akun lama. PIN dan semua sesi yang lama langsung tidak berlaku.
      s.getRange(u.baris, 4).setValue(b.sidik);
      u.sidik = b.sidik;
      return { ok: true, versi: VERSI, hasil: 'masuk', lama: true, akun: kartu_(u) };
    }
    if (!dibuka_()) return { ok: true, versi: VERSI, hasil: 'tutup' };
    if (daftarPengguna_().length >= MAKS_ANGGOTA) return { ok: true, versi: VERSI, hasil: 'penuh' };
    u = { id: 'u' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), email: email, nama: String(b.nama || '').slice(0, 40), sidik: b.sidik };
    var baris = s.getLastRow() + 1;
    if (baris > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 50);
    s.getRange(baris, 1, 1, KOLOM_PENGGUNA.length).setValues([[u.id, teks_(u.email), teks_(u.nama), u.sidik, '', kini_(), kini_(), 'aktif']]);
    return { ok: true, versi: VERSI, hasil: 'masuk', lama: false, akun: kartu_(u) };
  }

  if (b.aksi === 'anggota') {
    if (b.pendaftaran === 'buka' || b.pendaftaran === 'tutup') PropertiesService.getScriptProperties().setProperty('PENDAFTARAN', b.pendaftaran);
    u = b.id && cari_(function (x) { return x.id === b.id; });
    if (u) pengguna_().getRange(u.baris, 8).setValue(b.aktif === true ? 'aktif' : 'blokir');
    return {
      ok: true, versi: VERSI, hasil: 'daftar', dibuka: dibuka_(), maks: MAKS_ANGGOTA,
      anggota: daftarPengguna_().map(function (x) { return { id: x.id, nama: x.nama, email: x.email, dibuat: x.dibuat, terakhir: x.terakhir, aktif: x.aktif }; })
    };
  }
  return { ok: false, error: 'format' };
}
function kartu_(u) { return { id: u.id, nama: u.nama, email: u.email, kv: u.sidik.slice(0, 16) }; }

function hitungHarian_(hari) {
  var p = PropertiesService.getScriptProperties(), a = String(p.getProperty('EMAIL_HARIAN') || '').split(':');
  var n = a[0] === hari ? Number(a[1]) + 1 : 1;
  p.setProperty('EMAIL_HARIAN', hari + ':' + n);
  return n;
}

/** Spreadsheet milik satu anggota, dibuat saat pertama kali dibutuhkan. null = tidak berhak. */
function milik_(b) {
  var u = cari_(function (x) { return x.id === b.uid; });
  if (!u || !u.aktif || !b.kv || u.sidik.slice(0, 16) !== b.kv) return null;
  if (u.sheet) return SpreadsheetApp.openById(u.sheet);
  var ss = SpreadsheetApp.create('Ragadra - ' + (u.nama || u.email)), awal = ss.getSheets();
  ss.setSpreadsheetTimeZone(SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone());
  pengguna_().getRange(u.baris, 5).setValue(ss.getId());
  siapkanDi_(ss);
  awal.forEach(function (s) { ss.deleteSheet(s); });
  return ss;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Teks dari pengguna tidak boleh berubah menjadi rumus. */
function teks_(v) {
  v = v === null || v === undefined ? '' : String(v);
  return /^[=+\-@']/.test(v) ? "'" + v : v;
}

function isi_(s, kolom) {
  var n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, kolom.length).getValues() : [];
}

/** Dua lembar terbesar cukup dibaca sekali per permintaan, kecuali isinya baru saja ditulis. */
var BACAAN = {};
function isiSekali_(s, kolom) {
  var k = s.getName();
  return BACAAN[k] || (BACAAN[k] = isi_(s, kolom));
}

/** Menulis baris satu hari di tempatnya. false = barisnya belum ada atau jumlahnya berubah. */
function timpa_(s, isi, kolomKunci, tanggal, rows) {
  var awal = -1, n = 0;
  for (var i = 0; i < isi.length; i++) {
    if (String(isi[i][kolomKunci]).slice(0, 10) !== tanggal) continue;
    if (awal < 0) awal = i;
    if (i !== awal + n) return false;
    n++;
  }
  if (!n || n !== rows.length) return false;
  var sama = rows.every(function (r, a) {
    return r.every(function (v, b) { return String(v).replace(/^'/, '') === String(isi[awal + a][b]).replace(/^'/, ''); });
  });
  if (!sama) {
    s.getRange(awal + 2, 1, n, rows[0].length).setValues(rows);
    delete BACAAN[s.getName()];
  }
  return true;
}

function sidik_(teks) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, teks, Utilities.Charset.UTF_8)); }

/** Menjalankan f hanya kalau datanya berbeda dari yang terakhir ditulis. */
function kalauBerubah_(ss, nama, data, f) {
  var c = CacheService.getScriptCache(), k = nama + ':' + ss.getId(), v = sidik_(JSON.stringify(data));
  if (c.get(k) === v) return;
  f();
  c.put(k, v, 21600);
}

function centang_(h, baris, n) {
  h.getRange(baris, 1, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
}

function tgl_(iso) {
  var p = iso.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2], 12);
  var H = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var B = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return H[d.getDay()] + ', ' + p[2] + ' ' + B[p[1] - 1] + ' ' + p[0];
}
function tambah_(iso, n) {
  var p = iso.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2] + n, 12);
  return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
}
function senin_(iso) {
  var p = iso.split('-').map(Number);
  return tambah_(iso, -((new Date(p[0], p[1] - 1, p[2], 12).getDay() + 6) % 7));
}

/** Kunci: "2026-12-25#pushup#rumahan" di Harian, "2026-12-25#rumahan" di Ringkasan. */
function barisHarian_(d) {
  return d.items.map(function (i) {
    var biasa = i.id.indexOf('h_') === 0;
    return [i.done === true, teks_(i.label), teks_(i.target), tgl_(d.date), biasa ? 'Kebiasaan' : i.id.indexOf('x_') === 0 ? 'Di luar jadwal' : NAMA_JENIS[d.type],
      i.lv === null ? '' : i.lv + 1, i.mnt || '', d.date + '#' + i.id + '#' + d.type];
  });
}

function barisRingkasan_(d) {
  var l = d.items.filter(function (i) { return i.id.indexOf('h_') !== 0 && i.id.indexOf('x_') !== 0; });
  // Aktivitas di luar to-do: 20 menit atau lebih membuat hari dihitung sebagai latihan.
  var extra = d.items.reduce(function (a, i) {
    var m = i.id.indexOf('x_') === 0 && i.done === true && /([\d,]+) menit/.exec(i.target || '');
    return a + (m ? Number(m[1].replace(',', '.')) : 0);
  }, 0);
  var n = l.filter(function (i) { return i.done === true; }).length, p = l.length ? n / l.length : 0;
  var mnt = d.items.reduce(function (a, i) { return a + (i.done === true ? Number(i.mnt) || 0 : 0); }, 0);
  var hitung = extra >= 20 ? 'Latihan' : d.type === 'istirahat' ? (p > 0 ? 'Istirahat' : 'Belum') : p >= 0.7 ? 'Latihan' : p > 0 || extra > 0 ? 'Sebagian' : 'Belum';
  return [tgl_(d.date), NAMA_JENIS[d.type], n, l.length, p, hitung, d.rasa || '', teks_(d.alasan), teks_(d.catatan), mnt, d.updatedAt || 0, d.date + '#' + d.type];
}

function simpan_(ss, days, plan) {
  var h = ss.getSheetByName(HARIAN), r = ss.getSheetByName(RINGKASAN);
  var hv = isiSekali_(h, KOLOM_HARIAN), rv = isiSekali_(r, KOLOM_RINGKASAN);
  var kh = KOLOM_HARIAN.length - 1, kr = KOLOM_RINGKASAN.length - 1;
  var tulis = days.slice();

  // Rencana hari ini hanya mengisi baris yang belum pernah disentuh.
  if (plan && !days.some(function (d) { return d.date === plan.date; })) {
    var disentuh = rv.some(function (x) { return String(x[kr]).slice(0, 10) === plan.date; }) ||
      hv.some(function (x) { return String(x[kh]).slice(0, 10) === plan.date && x[0] === true; });
    if (!disentuh) tulis.push(plan);
  }
  // Hari yang barisnya sudah ada cukup ditimpa di tempat. Sisanya menyusun ulang lembar.
  if (tulis.length <= 20) {
    tulis = tulis.filter(function (d) { return !timpa_(h, hv, kh, d.date, barisHarian_(d)); });
    days = days.filter(function (d) { return !timpa_(r, rv, kr, d.date, [barisRingkasan_(d)]); });
  }
  if (tulis.length) {
    hv = isiSekali_(h, KOLOM_HARIAN);
    susunHarian_(h, hv, kh, tulis);
  }

  if (days.length) {
    rv = isiSekali_(r, KOLOM_RINGKASAN);
    var g = {};
    days.forEach(function (d) { g[d.date] = true; });
    var rb = rv.filter(function (x) { return x[kr] && !g[String(x[kr]).slice(0, 10)]; }).map(function (x) {
      return x.map(function (v, i) { return i === 7 || i === 8 ? teks_(v) : v; });
    }).concat(days.map(barisRingkasan_));
    rb.sort(function (a, b) { return String(a[kr]) < String(b[kr]) ? 1 : -1; });
    tulisSemua_(r, rb, rv.length);
  }
}

function susunHarian_(h, hv, kh, tulis) {
  var ganti = {};
  tulis.forEach(function (d) { ganti[d.date] = true; });
  var baru = hv.filter(function (x) { return x[kh] && !ganti[String(x[kh]).slice(0, 10)]; }).map(function (x) {
    return x.map(function (v, i) { return i >= 1 && i <= 4 ? teks_(v) : v; });
  });
  tulis.forEach(function (d) { baru = baru.concat(barisHarian_(d)); });
  // Terbaru di atas; urutan latihan dalam satu hari dipertahankan.
  baru = baru.map(function (x, i) { return { x: x, i: i, t: String(x[kh]).slice(0, 10) }; })
    .sort(function (a, b) { return a.t < b.t ? 1 : a.t > b.t ? -1 : a.i - b.i; }).map(function (o) { return o.x; });
  tulisSemua_(h, baru, hv.length);
  centang_(h, 2, baru.length);
}

function tulisSemua_(s, rows, lama) {
  delete BACAAN[s.getName()];
  // Lembar baru hanya 1.000 baris. Tambah sendiri sebelum penuh.
  var kurang = rows.length + 1 - s.getMaxRows();
  if (kurang > 0) s.insertRowsAfter(s.getMaxRows(), kurang + 500);
  if (rows.length) s.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  if (lama > rows.length) {
    var sisa = s.getRange(2 + rows.length, 1, lama - rows.length, s.getLastColumn());
    sisa.clearContent();
    sisa.clearDataValidations();
  }
}

function jadwal_(ss, week) {
  var s = ss.getSheetByName(JADWAL), lama = Math.max(0, s.getLastRow() - 1);
  tulisSemua_(s, week.map(function (w) {
    var t = tgl_(w.date).split(', ');
    return [t[0], t[1], NAMA_JENIS[w.type], teks_(w.isi)];
  }), lama);
}

function setelan_(ss, baru) {
  var s = ss.getSheetByName(SETELAN);
  if (baru) s.getRange('A2:B2').setValues([['settings', JSON.stringify(baru)]]);
  try { return JSON.parse(s.getRange('B2').getValue() || 'null'); } catch (x) { return null; }
}

function ambil_(ss) {
  var kr = KOLOM_RINGKASAN.length - 1, kh = KOLOM_HARIAN.length - 1, hari = {};
  isiSekali_(ss.getSheetByName(HARIAN), KOLOM_HARIAN).forEach(function (x) {
    var k = String(x[kh]).split('#');
    if (k.length < 3) return;
    var d = hari[k[0]] || (hari[k[0]] = { date: k[0], type: k[2], items: [], rasa: null, alasan: '', catatan: '', updatedAt: 0, saved: false });
    d.items.push({ id: k[1], label: String(x[1]), target: String(x[2]), done: x[0] === true, lv: x[5] === '' ? null : Number(x[5]) - 1, mnt: Number(x[6]) || 0 });
  });
  isiSekali_(ss.getSheetByName(RINGKASAN), KOLOM_RINGKASAN).forEach(function (x) {
    var d = hari[String(x[kr]).slice(0, 10)];
    if (!d) return;
    d.rasa = x[6] || null; d.alasan = String(x[7]); d.catatan = String(x[8]); d.updatedAt = Number(x[10]) || 0; d.saved = true;
  });
  return Object.keys(hari).map(function (k) { return hari[k]; }).filter(function (d) {
    return d.saved || d.items.some(function (i) { return i.done; });
  });
}

/** Mencentang langsung di spreadsheet ikut memperbarui ringkasan, dasbor, dan aplikasi web. */
function onEdit(e) {
  if (!e || !e.range) return;
  BACAAN = {};
  var s = e.range.getSheet();
  if (s.getName() !== HARIAN || e.range.getColumn() > 1 || e.range.getLastRow() < 2) return;
  var ss = s.getParent(), dari = Math.max(2, e.range.getRow());
  var kunci = s.getRange(dari, KOLOM_HARIAN.length, e.range.getLastRow() - dari + 1, 1).getValues(), ubah = {};
  kunci.forEach(function (k) { if (k[0]) ubah[String(k[0]).slice(0, 10)] = true; });
  var hari = {};
  isi_(s, KOLOM_HARIAN).forEach(function (x) {
    var k = String(x[7]).split('#');
    if (!ubah[k[0]]) return;
    var d = hari[k[0]] || (hari[k[0]] = { date: k[0], type: k[2], items: [], rasa: '', alasan: '', catatan: '', updatedAt: Date.now() });
    d.items.push({ id: k[1], target: String(x[2]), done: x[0] === true, mnt: Number(x[6]) || 0 });
  });
  var r = ss.getSheetByName(RINGKASAN), rv = isi_(r, KOLOM_RINGKASAN), baru = [];
  Object.keys(hari).forEach(function (t) {
    var d = hari[t], n = -1;
    rv.forEach(function (x, i) { if (String(x[11]).slice(0, 10) === t) n = i; });
    if (n >= 0) { d.rasa = rv[n][6]; d.alasan = rv[n][7]; d.catatan = rv[n][8]; }
    if (n >= 0) r.getRange(n + 2, 1, 1, 12).setValues([barisRingkasan_(d)]);
    else baru.push(barisRingkasan_(d));
  });
  if (baru.length) {
    var semua = isi_(r, KOLOM_RINGKASAN).map(function (x) {
      return x.map(function (v, i) { return i === 7 || i === 8 ? teks_(v) : v; });
    }).concat(baru).sort(function (a, b) { return String(a[11]) < String(b[11]) ? 1 : -1; });
    tulisSemua_(r, semua, semua.length - baru.length);
  }
  rekap_(ss);
}

/** Kartu petualang di Dasbor. */
function rpg_(ss, r) {
  ss.getSheetByName(DASBOR).getRange('C1:D4').setValues([
    ['Monster minggu ini', teks_(r.bos)], ['Level', r.level + ', ' + r.gelar], ['XP', r.xp], ['Emas', r.emas]
  ]);
}

/** Tabel mingguan yang menjadi sumber grafik. Istirahat dihitung paling banyak 3 hari per minggu. */
function rekap_(ss) {
  var d = ss.getSheetByName(DASBOR), w = {}, latihan = 0, istirahat = 0;
  isiSekali_(ss.getSheetByName(RINGKASAN), KOLOM_RINGKASAN).forEach(function (x) {
    if (!x[11]) return;
    var m = senin_(String(x[11]).slice(0, 10)), a = w[m] || (w[m] = [0, 0, 0]);
    if (x[5] === 'Latihan') { a[0]++; latihan++; }
    if (x[5] === 'Istirahat') { istirahat++; if (a[1] < 3) a[1]++; }
    a[2] += Number(x[9]) || 0;
  });
  var kini = senin_(Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd')), baris = [];
  for (var i = 11; i >= 0; i--) {
    var m = tambah_(kini, -7 * i), a = w[m] || [0, 0, 0];
    baris.push([tgl_(m).split(', ')[1].replace(/ \d{4}$/, ''), a[0], a[1], a[2]]);
  }
  d.getRange('A7:A18').setNumberFormat('@');
  d.getRange('A1').setValue('Ragadra').setFontSize(18).setFontWeight('bold').setFontColor(EMAS);
  d.getRange('A3:B4').setValues([['Total hari latihan', latihan], ['Total hari istirahat', istirahat]]);
  d.getRange('A6:D6').setValues([['Minggu mulai', 'Latihan', 'Istirahat', 'Menit aerobik']]).setFontWeight('bold').setBackground(KULIT).setFontColor(PERKAMEN);
  d.getRange('A7:D18').setValues(baris);
  d.setColumnWidth(1, 150);
}
