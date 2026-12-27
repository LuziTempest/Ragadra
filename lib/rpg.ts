import { peraga, type IdAdegan, type IdBenda, type IdMonster, type IdPahlawan, type NamaIkon } from "./aset";
import { AMBANG, MENIT_TAMBAHAN, addDays, bacaKm, hariPertama, itemKebiasaan, itemLatihan, itemTambahan, bacaMenit, menitTambahan, mingguRingan, persen, rentetan, senin, status } from "./engine";
import type { Jenis, Logs, Settings } from "./types";

/*
 * Semua hadiah dihitung dari riwayat latihan, tidak disimpan terpisah.
 * Jadi XP, level, emas, dan monster selalu cocok dengan centang di aplikasi maupun di spreadsheet.
 */
export const XP = { latihan: 10, kebiasaan: 5, hari: 30, istirahat: 60, perMenit: 1, maksTambahan: 60, bos: 80 };
export const EMAS = { hari: 25, istirahat: 25, bos: 100, level: 50 };

export type Pahlawan = IdPahlawan;
export const PAHLAWAN: Record<Pahlawan, { nama: string; tokoh: string; ket: string }> = {
  ksatria: { nama: "Ksatria", tokoh: "Ardan", ket: "Teguh dan disiplin" },
  penyihir: { nama: "Penyihir", tokoh: "Eldra", ket: "Tenang dan penuh strategi" },
  pemanah: { nama: "Pemanah", tokoh: "Sylwen", ket: "Lincah dan tahan jauh" },
  barbar: { nama: "Barbar", tokoh: "Brogan", ket: "Kuat dan pantang mundur" },
  pemburu: { nama: "Pemburu", tokoh: "Rowan", ket: "Sabar mengejar target" },
  paladin: { nama: "Paladin", tokoh: "Aurelia", ket: "Menjaga janji setiap hari" },
  bayangan: { nama: "Bayangan", tokoh: "Nyx", ket: "Cepat dan tanpa suara" },
  tabib: { nama: "Tabib", tokoh: "Mirelle", ket: "Pandai memulihkan diri" },
};

/** Kisah untuk setiap jenis latihan. Nama latihannya sendiri tetap ditulis apa adanya. */
export const KISAH: Record<Jenis, { judul: string; cerita: string; ikon: IdBenda; adegan: IdAdegan }> = {
  rumahan: { judul: "Barak Ksatria", cerita: "Tempa tenagamu sebelum gerbang kastil dibuka.", ikon: "palu", adegan: "barak" },
  kalistenik: { judul: "Menara Pencuri", cerita: "Panjat menara hanya dengan tubuhmu sendiri.", ikon: "menara", adegan: "menara" },
  jogging: { judul: "Jalur Hutan Pinus", cerita: "Antar pesan ke desa seberang sebelum gelap.", ikon: "sepatu-bersayap", adegan: "hutan-pinus" },
  boxing: { judul: "Arena Duel", cerita: "Lawan bayanganmu, ronde demi ronde.", ikon: "sarung-tangan", adegan: "arena" },
  pemulihan: { judul: "Pondok Penyihir", cerita: "Racik ramuan pemulih untuk perjalanan berikutnya.", ikon: "ramuan-tenaga", adegan: "pondok-penyihir" },
  istirahat: { judul: "Api Unggun", cerita: "Petualang hebat tahu kapan harus berkemah.", ikon: "api-unggun", adegan: "api-unggun" },
};

export interface Monster { id: IdMonster; nama: string; kisah: string; warna: string }
export const MONSTER: Monster[] = [
  { id: "goblin", nama: "Goblin Pemalas", kisah: "Berbisik: besok saja latihannya.", warna: "#7fb04f" },
  { id: "kerangka", nama: "Kerangka Kaku", kisah: "Sendinya berderit karena lupa peregangan.", warna: "#d9cbb0" },
  { id: "golem", nama: "Golem Rebahan", kisah: "Berat digerakkan, apalagi dari kasur.", warna: "#c08a5a" },
  { id: "mimik", nama: "Mimik Penggoda", kisah: "Menyamar jadi satu episode lagi.", warna: "#d9654f" },
  { id: "naga", nama: "Naga Begadang", kisah: "Penguasa malam yang mencuri waktu tidur.", warna: "#e0523f" },
  { id: "minotaur", nama: "Minotaur Ngambek", kisah: "Menyeruduk setiap niat bangun pagi.", warna: "#c0643f" },
  { id: "ratu-laba", nama: "Ratu Laba-laba Layar", kisah: "Jaringnya: gulir sebentar, tahu-tahu dua jam.", warna: "#a67be0" },
  { id: "serigala", nama: "Serigala Nanti Malam", kisah: "Melolong: olahraganya nanti malam saja.", warna: "#8fa3c8" },
  { id: "kesatria-hampa", nama: "Kesatria Hampa", kisah: "Membisikkan bahwa usahamu tidak ada gunanya.", warna: "#9a7ad8" },
  { id: "griffin", nama: "Griffin Tergesa", kisah: "Selalu menyuruhmu melewatkan pemanasan.", warna: "#d99a4a" },
  { id: "raja-lich", nama: "Raja Lich Penunda", kisah: "Sudah menunda selama seribu tahun.", warna: "#58c8b4" },
  // Minggu ringan mendapat lawan yang ringan juga.
  { id: "lendir", nama: "Lendir Santai", kisah: "Minggu ringan: cukup dihadapi pelan-pelan.", warna: "#6cc3b0" },
];
const BERAT = MONSTER.length - 1;

export interface Hadiah { xp: number; emas: number }
/** XP dan emas untuk satu hari. */
export function hadiahHari(s: Settings, logs: Logs, date: string, today: string): Hadiah {
  const l = logs[date];
  if (!l || date > today) return { xp: 0, emas: 0 };
  const st = status(s, logs, date, today);
  let xp = itemKebiasaan(l).filter((i) => i.done).length * XP.kebiasaan;
  if (l.type !== "istirahat") xp += itemLatihan(l).filter((i) => i.done).length * XP.latihan;
  xp += Math.round(Math.min(XP.maksTambahan, menitTambahan(l) * XP.perMenit));
  if (st === "istirahat") return { xp: xp + XP.istirahat, emas: EMAS.istirahat };
  if (st === "capai") return { xp: xp + XP.hari, emas: EMAS.hari };
  return { xp, emas: 0 };
}

/** Kerusakan pada monster minggu itu: 20 per hari yang dihitung, sebagian kalau belum tuntas. */
export function serangan(s: Settings, logs: Logs, date: string, today: string) {
  const l = logs[date];
  if (!l || date > today) return 0;
  const st = status(s, logs, date, today);
  if (st === "capai" || st === "istirahat") return 20;
  if (l.type === "istirahat") return 0;
  return Math.round(20 * Math.min(1, Math.max(persen(l) / AMBANG, menitTambahan(l) / MENIT_TAMBAHAN)));
}

export interface Bos { monster: Monster; mulai: string; hp: number; maks: number; kalah: boolean; peringkat: number }
const awalCerita = (s: Settings, logs: Logs) => {
  const d = hariPertama(logs);
  return d && d < s.startDate ? d : s.startDate;
};
export function bosMinggu(s: Settings, logs: Logs, mulai: string, today: string, awal = awalCerita(s, logs)): Bos {
  const akhir = addDays(mulai, 6);
  let hari = 0, kena = 0;
  for (let d = mulai; d <= akhir; d = addDays(d, 1)) {
    if (d >= awal) hari++;
    kena += serangan(s, logs, d, today);
  }
  // Minggu pertama yang dimulai di tengah jalan mendapat monster dengan HP lebih kecil.
  const maks = 20 * Math.max(1, Math.min(5, hari));
  const ke = Math.max(0, Math.round((Date.parse(mulai) - Date.parse(senin(s.startDate))) / 6048e5));
  // Minggu ringan (tiap minggu keenam) tidak memajukan giliran monster lain.
  const ringan = mingguRingan(s, mulai), giliran = ke - Math.floor(ke / 6);
  return { monster: MONSTER[ringan ? BERAT : giliran % BERAT], mulai, hp: Math.max(0, maks - kena), maks, kalah: kena >= maks, peringkat: Math.floor(ringan ? ke / 6 : giliran / BERAT) + 1 };
}

/* ---------- Level ---------- */
const GELAR: [number, string][] = [[1, "Petualang Baru"], [3, "Penjelajah"], [5, "Prajurit"], [8, "Pahlawan Desa"], [12, "Penjaga Kastil"], [16, "Pemburu Naga"], [20, "Legenda"]];
/** Benar kalau gelar berganti tepat di level ini. */
export const hitungGelarBaru = (n: number) => n > 1 && GELAR.some(([l]) => l === n);
/** XP untuk naik dari level n ke n+1. */
export const xpNaik = (n: number) => 100 + 50 * (n - 1);
export function hitungLevel(xp: number) {
  let level = 1, sisa = xp;
  while (sisa >= xpNaik(level)) sisa -= xpNaik(level++);
  const depan = GELAR.find(([n]) => n > level);
  return { level, sisa, perlu: xpNaik(level), gelar: GELAR.filter(([n]) => n <= level).at(-1)![1], berikut: depan ? { level: depan[0], gelar: depan[1] } : null };
}

/* ---------- Ringkasan petualang ---------- */
export type IdLencana = "sepatu-bot" | "tengkorak-mahkota" | "api" | "bintang" | "api-unggun" | "zirah" | "menara" | "sepatu-bersayap" | "sarung-tangan" | "peta" | "kepala-naga" | "mahkota";
export interface Lencana { id: string; nama: string; ket: string; ikon: IdLencana; kini: number; target: number }
export function petualang(s: Settings, logs: Logs, today: string) {
  let xp = 0, emas = 0, capai = 0, istirahat = 0, km = 0, menitExtra = 0;
  const jenis: Partial<Record<Jenis, number>> = {};
  for (const d of Object.keys(logs)) {
    const h = hadiahHari(s, logs, d, today), st = status(s, logs, d, today), l = logs[d];
    xp += h.xp; emas += h.emas;
    if (d > today) continue;
    if (st === "istirahat") istirahat++;
    if (st === "capai") { capai++; if (persen(l) >= AMBANG) jenis[l.type] = (jenis[l.type] ?? 0) + 1; }
    for (const i of l.items) if (i.done) km += bacaKm(i);
    menitExtra += itemTambahan(l).reduce((a, i) => a + (i.done ? bacaMenit(i) : 0), 0);
  }
  const minggu: Bos[] = [], awal = awalCerita(s, logs);
  for (let m = senin(awal); m <= today; m = addDays(m, 7)) minggu.push(bosMinggu(s, logs, m, today, awal));
  const menang = minggu.filter((b) => b.kalah);
  xp += menang.length * XP.bos;
  emas += menang.length * EMAS.bos;
  const lv = hitungLevel(xp);
  emas += (lv.level - 1) * EMAS.level;
  const dipakai = s.tebus.reduce((a, t) => a + t.harga, 0), r = rentetan(s, logs, today);
  const L = (id: string, nama: string, ket: string, ikon: IdLencana, kini: number, target: number): Lencana => ({ id, nama, ket, ikon, kini: Math.min(kini, target), target });
  const lencana = [
    L("quest1", "Langkah Pertama", "Tuntaskan 1 quest", "sepatu-bot", capai, 1),
    L("bos1", "Pembasmi Monster", "Kalahkan 1 monster mingguan", "tengkorak-mahkota", menang.length, 1),
    L("rentet7", "Api yang Menyala", "7 hari beruntun", "api", r.terbaik, 7),
    L("rentet30", "Bintang Penuntun", "30 hari beruntun", "bintang", r.terbaik, 30),
    L("istirahat5", "Penjaga Api Unggun", "5 hari istirahat", "api-unggun", istirahat, 5),
    L("ksatria10", "Zirah Tempa", "10 workout rumahan", "zirah", jenis.rumahan ?? 0, 10),
    L("menara10", "Penakluk Menara", "10 sesi kalistenik", "menara", jenis.kalistenik ?? 0, 10),
    L("hutan10", "Kurir Hutan", "10 sesi jogging", "sepatu-bersayap", jenis.jogging ?? 0, 10),
    L("arena10", "Juara Arena", "10 sesi shadow boxing", "sarung-tangan", jenis.boxing ?? 0, 10),
    L("km42", "Peta Terbentang", "42 km tercatat", "peta", Math.floor(km), 42),
    L("naga", "Penakluk Naga", "Kalahkan Naga Begadang", "kepala-naga", menang.some((b) => b.monster.id === "naga") ? 1 : 0, 1),
    L("quest100", "Mahkota Kerajaan", "100 quest tuntas", "mahkota", capai, 100),
  ];
  return { xp, ...lv, emas: Math.max(0, emas - dipakai), emasTotal: emas, minggu, menang, bos: bosMinggu(s, logs, senin(today), today), lencana, rentet: r, menitExtra };
}
export type Petualang = ReturnType<typeof petualang>;

export const HADIAH_AWAL = [
  { id: "film", nama: "Nonton film favorit", harga: 150 },
  { id: "game", nama: "Main game 1 jam", harga: 100 },
  { id: "buku", nama: "Beli buku baru", harga: 500 },
  { id: "alat", nama: "Beli perlengkapan olahraga", harga: 1000 },
];

/** Gambar kecil untuk setiap baris quest: peraga gerakannya kalau ada, kalau tidak sebuah benda. */
const BENDA_ITEM: Record<string, NamaIkon> = { h_tidur: "ramuan-tidur", h_makan: "mangkuk-sayur", h_minum: "kantong-air", x_sepeda: "sepatu-bersayap", x_renang: "kantong-air", x_bola: "sasaran", x_badminton: "busur" };
export const ikonItem = (id: string, nama = ""): NamaIkon => {
  const p = peraga(id, nama);
  return p ? `latihan-${p}` : BENDA_ITEM[id.startsWith("x_") ? id.split("_").slice(0, 2).join("_") : id] ?? (id.startsWith("h_") ? "ramuan-tenaga" : id.startsWith("x_") ? "peta" : "pedang-silang");
};
/** XP yang tertulis di baris quest. */
export const xpItem = (id: string) => (id === "istirahat" ? XP.istirahat : id.startsWith("h_") ? XP.kebiasaan : XP.latihan);
