import type { IdPahlawan } from "./aset";

export type Jenis = "rumahan" | "kalistenik" | "jogging" | "boxing" | "pemulihan" | "istirahat";
export type Rasa = "ringan" | "pas" | "berat";
export type Mulai = "pelan" | "daftar" | "terbiasa";

/** Satu baris to-do. Target disimpan apa adanya supaya riwayat tidak berubah ketika program naik. */
export interface Item {
  id: string;
  label: string;
  target: string;
  done: boolean;
  /** Anak tangga saat latihan ini dibuat. null = tidak ikut naik tingkat. */
  lv: number | null;
  /** Menit aerobik setara intensitas sedang (WHO: 1 menit berat = 2 menit sedang). */
  mnt: number;
}

export interface Log {
  date: string;
  type: Jenis;
  items: Item[];
  rasa: Rasa | null;
  alasan: string;
  catatan: string;
  updatedAt: number;
  /** Hanya lokal: isi hari sebelum diubah jadi istirahat, untuk tombol batal. */
  before?: { type: Jenis; items: Item[]; rasa: Rasa | null };
}

/**
 * Aturan buatan sendiri untuk satu latihan: latihan baru (id "c_..."), kebiasaan baru (id "h_..."),
 * atau pengganti target latihan bawaan. Tingkatnya dihitung mulai tanggal "sejak".
 */
export interface Khusus {
  nama: string;
  set: number;
  n: number;
  satuan: "kali" | "detik" | "menit";
  sisi: boolean;
  jeda: number;
  /** Tambahan jumlah setiap kali berhasil. 0 = tetap. */
  naik: number;
  kardio: boolean;
  /** Target berupa teks bebas, dipakai kebiasaan. */
  teks: string;
  sejak: string;
}
export type Kelompok = Jenis | "kebiasaan";

export interface Settings {
  nama: string;
  startDate: string;
  mulai: Mulai;
  palang: boolean;
  /** Indeks 0 = Senin. */
  jadwal: Jenis[];
  kebiasaan: boolean;
  /** Penyesuaian manual per latihan, dalam anak tangga. */
  geser: Record<string, number>;
  /** Hari yang ditukar jenisnya. */
  tukar: Record<string, Jenis>;
  /** Isi daftar buatan sendiri. Tidak ada = pakai bawaan. */
  susunan: Partial<Record<Kelompok, string[]>>;
  khusus: Record<string, Khusus>;
  pahlawan: IdPahlawan;
  /** Hadiah buatan sendiri dan riwayat penukarannya. */
  hadiah: { id: string; nama: string; harga: number }[];
  tebus: { nama: string; harga: number; date: string }[];
  updatedAt: number;
}

export type Logs = Record<string, Log>;
