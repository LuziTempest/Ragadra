import { TANAH } from "./aset";
import { JENIS } from "./program";
import { HADIAH_AWAL } from "./rpg";
import type { Item, Jenis, Kelompok, Khusus, Log, Rasa, Settings } from "./types";

/** Merapikan data dari luar (spreadsheet, file cadangan, permintaan web) sebelum dipakai. */
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
export const isTanggal = (v: unknown): v is string => typeof v === "string" && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
export const isJenis = (v: unknown): v is Jenis => typeof v === "string" && Object.hasOwn(JENIS, v);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export const ID = /^[a-z0-9_]{1,30}$/;
const angka = (v: unknown, min: number, maks: number, bawaan: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(maks, v)) : bawaan);

function bersihKhusus(v: unknown): Khusus | null {
  const o = obj(v), nama = str(o.nama, 80).trim();
  if (!nama) return null;
  return {
    nama, set: Math.round(angka(o.set, 1, 20, 1)), n: angka(o.n, 0.5, 1000, 10), satuan: ["kali", "detik", "menit"].includes(o.satuan as string) ? (o.satuan as Khusus["satuan"]) : "kali",
    sisi: o.sisi === true, jeda: Math.round(angka(o.jeda, 0, 900, 45)), naik: angka(o.naik, 0, 60, 0), kardio: o.kardio === true,
    teks: str(o.teks, 80), sejak: isTanggal(o.sejak) ? o.sejak : "2020-01-01",
  };
}

export function bersihLog(v: unknown): Log | null {
  const o = obj(v);
  if (!isTanggal(o.date) || !isJenis(o.type) || !Array.isArray(o.items)) return null;
  const items: Item[] = o.items.slice(0, 60).map(obj).filter((i) => ID.test(String(i.id))).map((i) => ({
    id: String(i.id), label: str(i.label, 80), target: str(i.target, 80), done: i.done === true,
    lv: Number.isInteger(i.lv) && (i.lv as number) >= 0 ? Math.min(i.lv as number, 50) : null,
    mnt: Number.isFinite(i.mnt) ? Math.max(0, Math.min(600, i.mnt as number)) : 0,
  }));
  if (!items.length) return null;
  return {
    date: o.date, type: o.type, items,
    rasa: ["ringan", "pas", "berat"].includes(o.rasa as string) ? (o.rasa as Rasa) : null,
    alasan: str(o.alasan, 80), catatan: str(o.catatan, 500), updatedAt: Number(o.updatedAt) || 0,
  };
}

export function bersihSettings(v: unknown): Settings | null {
  const o = obj(v);
  if (!isTanggal(o.startDate) || !Array.isArray(o.jadwal) || o.jadwal.length !== 7 || !o.jadwal.every(isJenis)) return null;
  return {
    nama: str(o.nama, 40), startDate: o.startDate,
    mulai: ["pelan", "daftar", "terbiasa"].includes(o.mulai as string) ? (o.mulai as Settings["mulai"]) : "daftar",
    palang: o.palang === true, jadwal: o.jadwal as Jenis[], kebiasaan: o.kebiasaan !== false,
    geser: Object.fromEntries(Object.entries(obj(o.geser)).filter(([k, n]) => ID.test(k) && Number.isInteger(n) && Math.abs(n as number) <= 50)) as Record<string, number>,
    tukar: Object.fromEntries(Object.entries(obj(o.tukar)).filter(([k, j]) => isTanggal(k) && isJenis(j)).slice(-60)) as Record<string, Jenis>,
    susunan: Object.fromEntries(Object.entries(obj(o.susunan)).filter(([k, d]) => (isJenis(k) || k === "kebiasaan") && Array.isArray(d))
      .map(([k, d]) => [k, [...new Set((d as unknown[]).filter((i): i is string => typeof i === "string" && ID.test(i)))].slice(0, 25)])) as Partial<Record<Kelompok, string[]>>,
    khusus: Object.fromEntries(Object.entries(obj(o.khusus)).filter(([k]) => ID.test(k)).slice(0, 100).map(([k, x]) => [k, bersihKhusus(x)]).filter(([, x]) => x)) as Record<string, Khusus>,
    pahlawan: typeof o.pahlawan === "string" && Object.hasOwn(TANAH.pahlawan, o.pahlawan) ? (o.pahlawan as Settings["pahlawan"]) : "ksatria",
    hadiah: Array.isArray(o.hadiah)
      ? o.hadiah.slice(0, 40).map(obj).filter((h) => ID.test(String(h.id)) && str(h.nama, 60).trim()).map((h) => ({ id: String(h.id), nama: str(h.nama, 60), harga: Math.round(angka(h.harga, 1, 100000, 100)) }))
      : HADIAH_AWAL,
    tebus: (Array.isArray(o.tebus) ? o.tebus : []).slice(-500).map(obj).filter((t) => isTanggal(t.date)).map((t) => ({ nama: str(t.nama, 60), harga: Math.round(angka(t.harga, 0, 100000, 0)), date: t.date as string })),
    updatedAt: Number(o.updatedAt) || 0,
  };
}
