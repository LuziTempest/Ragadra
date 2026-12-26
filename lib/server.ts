import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "hs_sesi";
export const UMUR = 60 * 60 * 24 * 180;
export interface Konfig { url: string; secret: string; pin: string }
/** kv = potongan sidik PIN. Begitu PIN diganti, sesi lama ditolak oleh spreadsheet. */
export interface Akun { id: string; nama: string; email: string; kv: string }

/** null = belum disambungkan. Kalau setengah terisi, jelaskan yang kurang. */
export function konfigurasi(): Konfig | { masalah: string } | null {
  const url = process.env.SHEETS_URL?.trim(), secret = process.env.SHEETS_SECRET?.trim(), pin = process.env.APP_PIN?.trim();
  if (!url && !secret) return null;
  if (!url || !/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return { masalah: "SHEETS_URL harus diawali https://script.google.com/ dan berakhiran /exec." };
  if (!secret) return { masalah: "SHEETS_SECRET belum diisi." };
  if (!pin || pin.length < 8) return { masalah: "APP_PIN belum diisi atau kurang dari 8 karakter." };
  return { url, secret, pin };
}

const hash = (s: string) => createHash("sha256").update(s).digest();
export const sama = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

/* ---------- PIN ---------- */
// Tanpa 0, O, 1, I, L, dan U supaya tidak salah baca.
const HURUF = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
/** 12 karakter acak, sekitar 58 bit: tidak realistis ditebak. */
export function buatPin() {
  let s = "";
  while (s.length < 12) for (const x of randomBytes(24)) if (x < 240 && s.length < 12) s += HURUF[x % 30];
  return `RGD-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
/** Hanya sidiknya yang disimpan di spreadsheet. null = bukan bentuk PIN anggota. */
export function sidikPin(k: Konfig, pin: string) {
  const p = pin.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^RGD/, "");
  return p.length === 12 ? createHmac("sha256", `pin:${k.secret}`).update(p).digest("hex") : null;
}

/* ---------- Sesi ---------- */
// Mengganti APP_PIN mengeluarkan semua perangkat pemilik, tanpa mengganggu anggota.
const tanda = (k: Konfig, isi: string, pemilik: boolean) => createHmac("sha256", `sesi:${k.secret}:${pemilik ? k.pin : ""}`).update(isi).digest("hex");

export async function pasangSesi(k: Konfig, a: Akun) {
  const isi = Buffer.from(JSON.stringify({ ...a, exp: Math.floor(Date.now() / 1000) + UMUR })).toString("base64url");
  (await cookies()).set(COOKIE, `${isi}.${tanda(k, isi, a.id === "pemilik")}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: UMUR });
}
export async function sesi(k: Konfig): Promise<Akun | null> {
  const [isi, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!isi || !sig) return null;
  try {
    const j = JSON.parse(Buffer.from(isi, "base64url").toString());
    if (typeof j?.id !== "string" || !sama(sig, tanda(k, isi, j.id === "pemilik")) || !(j.exp > Date.now() / 1000)) return null;
    return { id: j.id, nama: String(j.nama ?? ""), email: String(j.email ?? ""), kv: String(j.kv ?? "") };
  } catch { return null; }
}

export const alamat = (req: Request) => createHash("sha256").update(`ip:${req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "-"}`).digest("hex").slice(0, 32);

/* ---------- Memanggil skrip di spreadsheet ---------- */
const PESAN: Record<string, string> = {
  secret: "SHEETS_SECRET tidak cocok dengan kode di spreadsheet.",
  sibuk: "Spreadsheet sedang sibuk. Coba lagi sebentar lagi.",
  skrip: "Skrip di spreadsheet gagal berjalan.",
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function panggil(k: Konfig, muatan: object): Promise<{ j: any; error?: undefined; kode?: undefined } | { j?: undefined; error: string; kode?: string }> {
  try {
    const r = await fetch(k.url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ...muatan, secret: k.secret }), cache: "no-store", signal: AbortSignal.timeout(50_000) });
    const j = await r.json().catch(() => null);
    if (!j) return { error: "Google tidak mengizinkan akses. Pastikan aplikasi web Apps Script di-deploy dengan akses “Siapa saja”." };
    if (!j.ok) return { error: PESAN[j.error] ?? "Spreadsheet menolak data.", kode: j.error };
    return { j };
  } catch {
    return { error: "Spreadsheet tidak bisa dihubungi. Data tetap aman di perangkat ini." };
  }
}
/** Pesan untuk hasil akun yang bukan "masuk". */
export const HASIL: Record<string, string> = {
  salah: "Tidak cocok. Periksa lagi, lalu coba sekali lagi.",
  terkunci: "Terlalu banyak percobaan. Coba lagi 15 menit lagi.",
  blokir: "Akun ini dinonaktifkan oleh pengelola.",
  tutup: "Pendaftaran sedang ditutup oleh pengelola.",
  penuh: "Jumlah petualang sudah penuh.",
  jeda: "Kode baru saja dikirim. Tunggu satu menit sebelum meminta lagi.",
  sering: "Terlalu sering meminta kode. Coba lagi beberapa jam lagi.",
  jatah: "Jatah email hari ini habis. Coba lagi besok.",
  kedaluwarsa: "Kode sudah tidak berlaku. Minta kode baru.",
};
export const LAMA = "Skrip di spreadsheet masih versi lama. Pengelola perlu menempel ulang Code.gs dan men-deploy versi baru.";
