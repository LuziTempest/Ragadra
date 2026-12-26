import { JENIS, KEBIASAAN, LATIHAN, TETAP, type Latihan, type Step } from "./program";
import type { Item, Jenis, Kelompok, Log, Logs, Settings } from "./types";

/* ---------- Tanggal (selalu tanggal lokal, format YYYY-MM-DD) ---------- */
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const toDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
export const addDays = (s: string, n: number) => {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const diffDays = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);
/** 0 = Senin */
export const dow = (s: string) => (toDate(s).getDay() + 6) % 7;
export const senin = (s: string) => addDays(s, -dow(s));
export const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export const tanggal = (s: string, opt: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) =>
  toDate(s).toLocaleDateString("id-ID", opt);

/* ---------- Aturan program ---------- */
export const AMBANG = 0.7; // bagian latihan yang harus selesai supaya hari dihitung tercapai
export const KUOTA_ISTIRAHAT = 3; // hari istirahat per minggu yang dihitung penuh
export const SIKLUS = 6; // setiap minggu ke-6 adalah minggu ringan
export const TARGET_WHO = 150;
export const MENIT_TAMBAHAN = 20; // aktivitas di luar to-do sepanjang ini membuat hari dihitung tercapai

export const mingguKe = (s: Settings, date: string) => Math.floor(diffDays(senin(s.startDate), senin(date)) / 7) + 1;
export const mingguRingan = (s: Settings, date: string) => {
  const w = mingguKe(s, date);
  return w > 0 && w % SIKLUS === 0;
};
export const jenisHari = (s: Settings, logs: Logs, date: string): Jenis =>
  logs[date]?.type ?? s.tukar[date] ?? s.jadwal[dow(date)];

const isKebiasaan = (id: string) => id.startsWith("h_");
export const isTambahan = (id: string) => id.startsWith("x_");
export const itemLatihan = (l: Log) => l.items.filter((i) => !isKebiasaan(i.id) && !isTambahan(i.id));
export const itemTambahan = (l: Log) => l.items.filter((i) => isTambahan(i.id));
export const itemKebiasaan = (l: Log) => l.items.filter((i) => isKebiasaan(i.id));
export const persen = (l: Log) => {
  const it = itemLatihan(l);
  return it.length ? it.filter((i) => i.done).length / it.length : 0;
};

/* ---------- Latihan bawaan dan buatan sendiri ---------- */
/** Isi satu kelompok: susunan pengguna kalau ada, kalau tidak bawaan. */
export const isiKelompok = (s: Settings, k: Kelompok): string[] => s.susunan[k] ?? (k === "kebiasaan" ? KEBIASAAN : JENIS[k].isi);

/** Definisi latihan. Aturan buatan sendiri menggantikan tangga bawaan. undefined = baris teks tanpa hitungan. */
export function latihan(s: Settings, id: string): Latihan | undefined {
  const k = s.khusus[id], asal = LATIHAN[id];
  if (!k || isKebiasaan(id)) return asal;
  const langkah = Array.from({ length: k.naik > 0 ? 20 : 1 }, (_, i): Step => ({ nama: k.nama, set: k.set, n: k.n + i * k.naik, satuan: k.satuan, jeda: k.jeda, sisi: k.sisi }));
  return {
    id, nama: k.nama, cara: asal?.cara ?? TETAP[id]?.cara ?? [], tangga: langkah, mulai: { pelan: 0, daftar: 0, terbiasa: 0 },
    bertahap: true, aerobik: k.kardio && k.satuan === "menit" ? asal?.aerobik || 1 : 0,
  };
}
export const namaLatihan = (s: Settings, id: string) => s.khusus[id]?.nama ?? LATIHAN[id]?.nama ?? TETAP[id]?.label;
export const caraLatihan = (s: Settings, id: string) => latihan(s, id)?.cara ?? TETAP[id]?.cara ?? [];
export const semuaId = (s: Settings) => [...new Set([...Object.keys(LATIHAN), ...Object.keys(s.khusus).filter((i) => !isKebiasaan(i))])];

/** Membaca kembali target yang ditulis teksTarget, termasuk yang diubah sendiri untuk satu hari. */
export function bacaTarget(id: string, teks: string): Pick<Step, "set" | "n" | "satuan" | "sisi"> & { jeda?: number } | null {
  const f = (x: string) => Number(x.replace(",", "."));
  let m = /^(\d+)× lari ([\d,]+) menit, jalan ([\d,]+) menit$/.exec(teks);
  if (m) return { set: +m[1], n: f(m[2]), satuan: "menit", jeda: f(m[3]) * 60 };
  if ((m = /^(\d+) ronde × ([\d,]+) menit$/.exec(teks))) return { set: +m[1], n: f(m[2]), satuan: "menit" };
  if ((m = /^(?:(\d+) × )?([\d,]+) (kali|detik|menit)( per sisi)?$/.exec(teks)))
    return { set: m[1] ? +m[1] : 1, n: f(m[2]), satuan: m[3] as Step["satuan"], sisi: !!m[4], ...(id === "jog" ? { jeda: 0 } : {}) };
  return null;
}
/** Langkah nyata sebuah baris: angka dari targetnya, jeda dari definisinya. */
export function langkahItem(s: Settings, it: Item): Step | null {
  const b = bacaTarget(it.id, it.target);
  if (!b) return null;
  const l = latihan(s, it.id);
  return { nama: it.label, ...b, jeda: b.jeda ?? l?.tangga[Math.min(it.lv ?? 0, l.tangga.length - 1)].jeda ?? 45 };
}

const clamp = (n: number, l: Latihan) => Math.max(0, Math.min(l.tangga.length - 1, n));

/**
 * Tingkat setiap latihan dihitung ulang dari riwayat, jadi tidak pernah "nyasar":
 * mengubah centang lama otomatis memperbaiki target berikutnya.
 */
export function tingkat(s: Settings, logs: Logs, sebelum: string): Record<string, number> {
  const lv: Record<string, number> = {};
  const gagal: Record<string, number> = {};
  const lulus: Record<string, number> = {};
  const terakhir: Record<string, string> = {};
  const def: Record<string, Latihan> = {};
  for (const id of semuaId(s)) {
    const l = (def[id] = latihan(s, id)!);
    lv[id] = clamp(l.mulai[s.mulai] + (s.geser[id] ?? 0), l);
  }

  const jedaPanjang = (id: string, date: string) => {
    // Lebih dari 3 minggu tanpa latihan ini: kembali dua anak tangga.
    if (terakhir[id] && diffDays(terakhir[id], date) > 21) {
      lv[id] = clamp(lv[id] - 2, def[id]);
      terakhir[id] = date;
    }
  };

  for (const date of Object.keys(logs).filter((d) => d < sebelum).sort()) {
    const log = logs[date];
    // Jogging di luar jadwal menjaga kebugaran lari, tapi tidak menaikkan tingkat.
    if (log.items.some((i) => i.id.startsWith("x_jogging") && i.done)) terakhir.jog = date;
    if (log.type === "istirahat" || !itemLatihan(log).some((i) => i.done)) continue;
    const ringan = mingguRingan(s, date);
    for (const it of log.items) {
      const l = def[it.id];
      if (!l || (s.khusus[l.id] && date < s.khusus[l.id].sejak)) continue;
      jedaPanjang(l.id, date);
      if (it.done) terakhir[l.id] = date;
      if (ringan) continue;
      if (it.done) {
        gagal[l.id] = 0;
        if (log.rasa === "berat") continue;
        lulus[l.id] = (lulus[l.id] ?? 0) + (log.rasa === "ringan" ? l.sesi ?? 1 : 1);
        if (lulus[l.id] < (l.sesi ?? 1)) continue;
        lulus[l.id] = 0;
        lv[l.id] = clamp(lv[l.id] + (log.rasa === "ringan" && !l.bertahap ? 2 : 1), l);
      } else if ((gagal[l.id] = (gagal[l.id] ?? 0) + 1) >= 2) {
        lv[l.id] = clamp(lv[l.id] - 1, l);
        gagal[l.id] = 0;
      }
    }
  }
  for (const id of Object.keys(lv)) jedaPanjang(id, sebelum);
  return lv;
}

const angka = (n: number) => String(n).replace(".", ",");
export function teksTarget(id: string, st: Step): string {
  const sisi = st.sisi ? " per sisi" : "";
  if (id === "jog") return !st.jeda ? `${angka(st.n)} menit` : `${st.set}× lari ${angka(st.n)} menit, jalan ${angka(st.jeda / 60)} menit`;
  if (id === "shadow") return `${st.set} ronde × ${angka(st.n)} menit`;
  return (st.set > 1 ? `${st.set} × ` : "") + `${angka(st.n)} ${st.satuan}${sisi}`;
}

/** Minggu ringan: gerakan dan jadwal sama, volume sekitar 60%. */
export function keringanan(st: Step): Step {
  return st.set > 1
    ? { ...st, set: Math.max(1, Math.round(st.set * 0.6)) }
    : { ...st, n: st.satuan === "menit" ? Math.round(st.n * 0.7) : st.n };
}

export function menitAerobik(l: Latihan, st: Step) {
  if (!l.aerobik) return 0;
  const kerja = st.set * st.n * l.aerobik;
  const jalan = l.id === "jog" ? (st.set * st.jeda) / 60 : 0;
  return Math.round(kerja + jalan);
}

export function langkah(s: Settings, id: string, lv: number, date: string): Step {
  const st = latihan(s, id)!.tangga[lv];
  return mingguRingan(s, date) ? keringanan(st) : st;
}

export function buatItem(s: Settings, lv: Record<string, number>, id: string, date: string): Item {
  const l = latihan(s, id), k = s.khusus[id];
  if (!l) return { id, label: k?.nama ?? TETAP[id]?.label ?? id, target: k?.teks ?? TETAP[id]?.target ?? "", done: false, lv: null, mnt: TETAP[id]?.mnt ?? 0 };
  const st = langkah(s, id, lv[id] ?? 0, date);
  return { id, label: st.nama, target: teksTarget(id, st), done: false, lv: l.tangga.length > 1 ? lv[id] ?? 0 : null, mnt: id === "jalancepat" ? Math.round(st.n) : menitAerobik(l, st) };
}

export function buatHari(s: Settings, logs: Logs, date: string, paksa?: Jenis): Log {
  const type = paksa ?? s.tukar[date] ?? s.jadwal[dow(date)];
  const lv = tingkat(s, logs, date);
  const ids = isiKelompok(s, type).map((i) => (i === "tarik" && s.palang ? "pullup" : i));
  if (s.kebiasaan) ids.push(...isiKelompok(s, "kebiasaan"));
  return { date, type, items: ids.map((id) => buatItem(s, lv, id, date)), rasa: null, alasan: "", catatan: "", updatedAt: 0 };
}

/** Log yang tersimpan, atau rencana kalau hari itu belum disentuh. */
export const hari = (s: Settings, logs: Logs, date: string) => logs[date] ?? buatHari(s, logs, date);

/** Perkiraan durasi latihan dalam menit. */
export function durasi(s: Settings, l: Log) {
  let dtk = 0;
  for (const it of itemLatihan(l)) {
    const st = langkahItem(s, it);
    if (!st) continue;
    const satu = st.satuan === "kali" ? st.n * 3 : st.satuan === "detik" ? st.n : st.n * 60;
    dtk += st.set * satu * (st.sisi ? 2 : 1) + (it.id === "jog" ? st.set : st.set - 1) * st.jeda;
  }
  return Math.round(dtk / 60);
}

/* ---------- Aktivitas di luar to-do ---------- */
export interface Aktivitas { jenis: string; nama: string; menit: number; km: number; berat: boolean; kardio: boolean }
export const teksTambahan = (menit: number, km: number) => `${angka(menit)} menit${km ? `, ${angka(km)} km` : ""}`;
export const itemAktivitas = (a: Aktivitas, kode: string): Item => ({
  id: `x_${a.jenis}_${kode}`, label: a.nama, target: teksTambahan(a.menit, a.km), done: true, lv: null,
  mnt: a.kardio ? Math.round(a.menit * (a.berat ? 2 : 1)) : 0,
});
export const bacaMenit = (it: Item) => Number(/([\d,]+) menit/.exec(it.target)?.[1].replace(",", ".") ?? 0);
export const bacaKm = (it: Item) => Number(/([\d,]+) km/.exec(`${it.label} ${it.target}`)?.[1].replace(",", ".") ?? 0);
export const menitTambahan = (l: Log) => itemTambahan(l).reduce((a, i) => a + (i.done ? bacaMenit(i) : 0), 0);
/** Kecepatan, misalnya "7:30 per km". */
export function pace(it: Item) {
  const km = bacaKm(it), d = km ? Math.round((bacaMenit(it) * 60) / km) : 0;
  return d ? `${Math.floor(d / 60)}:${String(d % 60).padStart(2, "0")} per km` : "";
}

/** Tanggal tercatat paling awal, tanpa mengurutkan seluruh riwayat. */
export function hariPertama(logs: Logs): string | undefined {
  let a: string | undefined;
  for (const d in logs) if (a === undefined || d < a) a = d;
  return a;
}

/* ---------- Status dan statistik ---------- */
export type Status = "capai" | "sebagian" | "istirahat" | "netral" | "lewat" | "nanti" | "luar";

export function status(s: Settings, logs: Logs, date: string, today: string): Status {
  if (date < s.startDate && !logs[date]) return "luar";
  const l = logs[date], extra = l ? menitTambahan(l) : 0;
  if (extra >= MENIT_TAMBAHAN) return "capai";
  const jenis = jenisHari(s, logs, date);
  if (jenis === "istirahat") {
    if (!l || persen(l) === 0) return date > today ? "nanti" : "netral";
    // Istirahat ke-4 dan seterusnya dalam seminggu tetap aman, hanya tidak menambah hitungan.
    let ke = 0;
    for (let d = senin(date); d <= date; d = addDays(d, 1)) if (logs[d]?.type === "istirahat" && persen(logs[d]) > 0) ke++;
    return ke <= KUOTA_ISTIRAHAT ? "istirahat" : "netral";
  }
  const p = l ? persen(l) : 0;
  if (p >= AMBANG) return "capai";
  if (p > 0 || extra > 0) return "sebagian";
  return date >= today ? "nanti" : "lewat";
}

/** Rentetan bertahan kalau bolong satu hari, dan mulai lagi setelah dua hari bolong beruntun. */
export function rentetan(s: Settings, logs: Logs, today: string) {
  const awal = hariPertama(logs) ?? today;
  let kini = 0, terbaik = 0, bolong = 0;
  for (let d = awal < s.startDate ? awal : s.startDate; d <= today; d = addDays(d, 1)) {
    const st = status(s, logs, d, today);
    if (st === "capai" || st === "istirahat") { kini++; bolong = 0; }
    else if (st === "lewat" && ++bolong >= 2) kini = 0;
    else if (st === "sebagian") bolong = 0;
    terbaik = Math.max(terbaik, kini);
  }
  return { kini, terbaik };
}

export interface Minggu {
  mulai: string; capai: number; istirahat: number; sebagian: number; lewat: number; netral: number; menit: number; konsistensi: number | null;
}
export function minggu(s: Settings, logs: Logs, mulai: string, today: string): Minggu {
  const r: Minggu = { mulai, capai: 0, istirahat: 0, sebagian: 0, lewat: 0, netral: 0, menit: 0, konsistensi: null };
  for (let i = 0; i < 7; i++) {
    const d = addDays(mulai, i);
    const st = status(s, logs, d, today);
    if (st !== "nanti" && st !== "luar") r[st]++;
    for (const it of logs[d]?.items ?? []) if (it.done) r.menit += it.mnt;
  }
  const n = r.capai + r.istirahat + r.sebagian + r.lewat;
  r.konsistensi = n ? (r.capai + r.istirahat) / n : null;
  return r;
}
export function daftarMinggu(s: Settings, logs: Logs, today: string, n: number) {
  const akhir = senin(today);
  return Array.from({ length: n }, (_, i) => minggu(s, logs, addDays(akhir, -7 * (n - 1 - i)), today));
}

/** Titik grafik tangga untuk satu latihan. */
export const riwayat = (logs: Logs, id: string) =>
  Object.keys(logs).sort().flatMap((d) => {
    const it = logs[d].items.find((i) => i.id === id && i.done && i.lv !== null);
    return it ? [{ date: d, lv: it.lv as number, label: it.label, target: it.target }] : [];
  });

/** Sama seperti riwayat, untuk semua latihan sekaligus dalam satu kali baca. */
export function riwayatSemua(logs: Logs) {
  const r: Record<string, ReturnType<typeof riwayat>> = {};
  for (const d of Object.keys(logs).sort()) {
    const sudah = new Set<string>();
    for (const it of logs[d].items) if (it.done && it.lv !== null && !sudah.has(it.id)) {
      sudah.add(it.id);
      (r[it.id] ??= []).push({ date: d, lv: it.lv, label: it.label, target: it.target });
    }
  }
  return r;
}

/** Hari istirahat berikutnya di minggu yang sama yang aman ditukar dengan hari ini. */
export function bisaTukar(s: Settings, logs: Logs, date: string): string | null {
  const jenis = jenisHari(s, logs, date);
  if (jenis === "istirahat") return null;
  const keras = (a: Jenis, b: Jenis) => a === b || (["rumahan", "kalistenik"].includes(a) && ["rumahan", "kalistenik"].includes(b));
  for (let d = addDays(date, 1); d <= addDays(senin(date), 6); d = addDays(d, 1)) {
    if (jenisHari(s, logs, d) !== "istirahat" || logs[d]) continue;
    const sblm = addDays(d, -1) === date ? "istirahat" : jenisHari(s, logs, addDays(d, -1));
    if (!keras(jenis, sblm) && !keras(jenis, jenisHari(s, logs, addDays(d, 1)))) return d;
  }
  return null;
}

/** Peringatan ringan untuk jadwal buatan sendiri. */
export function cekJadwal(j: Jenis[]): string[] {
  const w: string[] = [];
  const kuat = (x: Jenis) => x === "rumahan" || x === "kalistenik";
  const beruntun = (f: (x: Jenis) => boolean) => j.some((x, i) => f(x) && f(j[(i + 1) % 7]));
  if (beruntun((x) => x === "jogging")) w.push("Ada dua hari jogging berurutan. Beri jeda sehari di antaranya.");
  if (beruntun(kuat)) w.push("Ada dua hari latihan kekuatan berurutan. Otot butuh sekitar 48 jam untuk pulih.");
  if (j.filter(kuat).length < 2) w.push("Latihan kekuatan kurang dari 2 hari. WHO menyarankan sedikitnya 2 hari seminggu.");
  if (!j.includes("istirahat")) w.push("Belum ada hari istirahat penuh. Sisakan sedikitnya satu.");
  return w;
}

/** Segmen untuk timer. */
export interface Segmen { nama: string; dtk: number; kerja: boolean }
export function segmen(s: Settings, it: Item): Segmen[] | null {
  const st = langkahItem(s, it);
  if (!st || st.satuan === "kali") return null;
  const dtk = st.satuan === "menit" ? st.n * 60 : st.n;
  const out: Segmen[] = [];
  for (let i = 1; i <= st.set; i++) {
    const n = st.set > 1 ? ` ${i} dari ${st.set}` : "";
    if (st.sisi) out.push({ nama: `Sisi kiri${n}`, dtk, kerja: true }, { nama: `Sisi kanan${n}`, dtk, kerja: true });
    else out.push({ nama: it.id === "jog" ? `Lari${n}` : it.id === "shadow" ? `Ronde${n}` : `${it.label}${n}`, dtk, kerja: true });
    if (st.jeda && (i < st.set || it.id === "jog")) out.push({ nama: it.id === "jog" ? "Jalan" : "Jeda", dtk: st.jeda, kerja: false });
  }
  return out;
}
