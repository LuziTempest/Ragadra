"use client";
import { useSyncExternalStore } from "react";
import { KUNCI_TAMPILAN } from "./tampilan-awal";

/** Pilihan tampilan, disimpan per perangkat. Setiap nilai menjadi atribut data-* di <html>. */
export const PILIHAN = {
  tema: { judul: "Suasana", opsi: { gelap: "Kedai malam", kastil: "Kastil batu", terang: "Perkamen" } },
  aksen: { judul: "Warna utama", opsi: { emas: "Emas", zamrud: "Zamrud", rubi: "Rubi" } },
  teks: { judul: "Ukuran tulisan", opsi: { kecil: "Kecil", sedang: "Sedang", besar: "Besar", jumbo: "Sangat besar" } },
  huruf: { judul: "Jenis huruf", opsi: { fantasi: "Fantasi", buku: "Buku", polos: "Polos" } },
  kontras: { judul: "Ketebalan tulisan", opsi: { biasa: "Biasa", tegas: "Lebih tegas" } },
  jarak: { judul: "Jarak antarbaris", opsi: { lega: "Lega", rapat: "Rapat" } },
  gerak: { judul: "Animasi", opsi: { penuh: "Nyala", diam: "Mati" } },
  tokoh: { judul: "Pahlawan dan monster", opsi: { hidup: "Bergerak", diam: "Diam", tanpa: "Sembunyikan" } },
  latar: { judul: "Pemandangan", opsi: { hidup: "Bergerak", diam: "Diam", tanpa: "Polos" } },
  ikon: { judul: "Gambar kecil", opsi: { warna: "Berwarna", satu: "Satu warna" } },
  peraga: { judul: "Peraga latihan di daftar quest", opsi: { hidup: "Bergerak", diam: "Diam", tanpa: "Tanda saja" } },
  bingkai: { judul: "Bingkai panel", opsi: { hias: "Berukir", polos: "Sederhana" } },
  adegan: { judul: "Tempat di spanduk Quest", opsi: { ikut: "Ikut quest", "gerbang-naga": "Gerbang", barak: "Barak", menara: "Menara", "hutan-pinus": "Hutan", arena: "Arena", "pondok-penyihir": "Pondok", "api-unggun": "Kemah" } },
} as const;
export type Kunci = keyof typeof PILIHAN;
/** Pilihan yang tampil di panel "Gambar dan tokoh". Sisanya di panel "Tampilan". */
export const ELEMEN: Kunci[] = ["tokoh", "latar", "peraga", "ikon", "bingkai", "adegan"];
export type Tampilan = { [K in Kunci]: keyof (typeof PILIHAN)[K]["opsi"] };
export const BAWAAN: Tampilan = { tema: "gelap", aksen: "emas", teks: "sedang", huruf: "fantasi", kontras: "biasa", jarak: "lega", gerak: "penuh", tokoh: "hidup", latar: "hidup", ikon: "warna", peraga: "hidup", bingkai: "hias", adegan: "ikut" };

function baca(): Tampilan {
  const d = document.documentElement.dataset;
  return Object.fromEntries((Object.keys(BAWAAN) as Kunci[]).map((k) => [k, d[k] && d[k]! in PILIHAN[k].opsi ? d[k] : BAWAAN[k]])) as Tampilan;
}
let kini: Tampilan | null = null;
const dengar = new Set<() => void>();

export function aturTampilan(p: Partial<Tampilan>) {
  kini = { ...(kini ?? baca()), ...p };
  Object.assign(document.documentElement.dataset, kini);
  try { localStorage.setItem(KUNCI_TAMPILAN, JSON.stringify(kini)); } catch { /* tetap berlaku sampai halaman ditutup */ }
  dengar.forEach((f) => f());
}
export const useTampilan = (): Tampilan =>
  useSyncExternalStore((f) => { dengar.add(f); return () => dengar.delete(f); }, () => (kini ??= baca()), () => BAWAAN);
