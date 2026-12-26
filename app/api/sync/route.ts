import { bersihLog, bersihSettings, isJenis, isTanggal } from "@/lib/periksa";
import { konfigurasi, sudahMasuk } from "@/lib/server";

export const maxDuration = 60;

const PESAN: Record<string, string> = {
  secret: "SHEETS_SECRET tidak cocok dengan kode di spreadsheet.",
  sibuk: "Spreadsheet sedang sibuk. Dicoba lagi sebentar lagi.",
  skrip: "Skrip di spreadsheet gagal berjalan.",
};

export async function POST(req: Request) {
  const k = konfigurasi();
  if (!k || "masalah" in k) return Response.json({ error: "Belum disambungkan." }, { status: 503 });
  if (!(await sudahMasuk(k))) return Response.json({ error: "Masuk dulu." }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return Response.json({ error: "Data tidak terbaca." }, { status: 400 });

  const ada = <T,>(x: T | null): x is T => x !== null;
  const muatan = {
    secret: k.secret,
    days: (Array.isArray(b.days) ? b.days : []).slice(0, 1000).map(bersihLog).filter(ada),
    plan: bersihLog(b.plan),
    settings: bersihSettings(b.settings),
    rpg: b.rpg && typeof b.rpg === "object"
      ? { level: Number(b.rpg.level) || 1, gelar: String(b.rpg.gelar ?? "").slice(0, 40), xp: Number(b.rpg.xp) || 0, emas: Number(b.rpg.emas) || 0, bos: String(b.rpg.bos ?? "").slice(0, 60) }
      : null,
    week: Array.isArray(b.week)
      ? b.week.slice(0, 14).filter((w: { date?: unknown; type?: unknown }) => isTanggal(w?.date) && isJenis(w?.type)).map((w: { date: string; type: string; isi?: unknown }) => ({ date: w.date, type: w.type, isi: String(w.isi ?? "").slice(0, 1000) }))
      : null,
  };
  try {
    const r = await fetch(k.url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(muatan), cache: "no-store", signal: AbortSignal.timeout(45_000) });
    const j = await r.json().catch(() => null);
    if (!j) return Response.json({ error: "Google tidak mengizinkan akses. Pastikan aplikasi web Apps Script di-deploy dengan akses “Siapa saja”." }, { status: 502 });
    if (!j.ok) return Response.json({ error: PESAN[j.error] ?? "Spreadsheet menolak data." }, { status: 502 });
    return Response.json({ days: (j.days ?? []).map(bersihLog).filter(ada), settings: bersihSettings(j.settings), usang: !(j.versi >= 2) });
  } catch {
    return Response.json({ error: "Spreadsheet tidak bisa dihubungi. Data tetap aman di perangkat ini." }, { status: 502 });
  }
}
