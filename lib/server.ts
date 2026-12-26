import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "hs_sesi";
export const UMUR = 60 * 60 * 24 * 180;

/** null = belum disambungkan. Kalau setengah terisi, jelaskan yang kurang. */
export function konfigurasi(): { url: string; secret: string; pin: string } | { masalah: string } | null {
  const url = process.env.SHEETS_URL?.trim(), secret = process.env.SHEETS_SECRET?.trim(), pin = process.env.APP_PIN?.trim();
  if (!url && !secret) return null;
  if (!url || !/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return { masalah: "SHEETS_URL harus diawali https://script.google.com/ dan berakhiran /exec." };
  if (!secret) return { masalah: "SHEETS_SECRET belum diisi." };
  if (!pin || pin.length < 8) return { masalah: "APP_PIN belum diisi atau kurang dari 8 karakter." };
  return { url, secret, pin };
}

const hash = (s: string) => createHash("sha256").update(s).digest();
export const samaPin = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

const tanda = (k: { secret: string; pin: string }, exp: string) => createHmac("sha256", `${k.secret}:${k.pin}`).update(exp).digest("hex");
export function buatToken(k: { secret: string; pin: string }) {
  const exp = String(Math.floor(Date.now() / 1000) + UMUR);
  return `${exp}.${tanda(k, exp)}`;
}
export async function sudahMasuk(k: { secret: string; pin: string }) {
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  return timingSafeEqual(hash(sig), hash(tanda(k, exp)));
}
