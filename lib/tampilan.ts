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
} as const;
export type Kunci = keyof typeof PILIHAN;
export type Tampilan = { [K in Kunci]: keyof (typeof PILIHAN)[K]["opsi"] };
export const BAWAAN: Tampilan = { tema: "gelap", aksen: "emas", teks: "sedang", huruf: "fantasi", kontras: "biasa", jarak: "lega", gerak: "penuh" };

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
