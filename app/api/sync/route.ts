import { bersihLog, bersihSettings, isJenis, isTanggal } from "@/lib/periksa";
import { konfigurasi, panggil, sesi } from "@/lib/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  const k = konfigurasi();
  if (!k || "masalah" in k) return Response.json({ error: "Belum disambungkan." }, { status: 503 });
  const akun = await sesi(k);
  if (!akun) return Response.json({ error: "Masuk dulu." }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return Response.json({ error: "Data tidak terbaca." }, { status: 400 });

  // Data di tab ini milik akun lain: tolak supaya tidak masuk ke spreadsheet yang salah.
  if (typeof b.akun === "string" ? b.akun !== akun.id : akun.id !== "pemilik") return Response.json({ error: "Akun berganti." }, { status: 409 });

  const ada = <T,>(x: T | null): x is T => x !== null;
  const muatan = {
    uid: akun.id, kv: akun.kv,
    days: (Array.isArray(b.days) ? b.days : []).slice(0, 1000).map(bersihLog).filter(ada),
    plan: bersihLog(b.plan),
    sidik: b.sidik && typeof b.sidik === "object" ? Object.fromEntries(Object.entries(b.sidik).filter(([k, v]) => /^\d{4}-\d\d$/.test(k) && typeof v === "string").map(([k, v]) => [k, String(v).slice(0, 40)])) : null,
    settings: bersihSettings(b.settings),
    rpg: b.rpg && typeof b.rpg === "object"
      ? { level: Number(b.rpg.level) || 1, gelar: String(b.rpg.gelar ?? "").slice(0, 40), xp: Number(b.rpg.xp) || 0, emas: Number(b.rpg.emas) || 0, bos: String(b.rpg.bos ?? "").slice(0, 60) }
      : null,
    week: Array.isArray(b.week)
      ? b.week.slice(0, 14).filter((w: { date?: unknown; type?: unknown }) => isTanggal(w?.date) && isJenis(w?.type)).map((w: { date: string; type: string; isi?: unknown }) => ({ date: w.date, type: w.type, isi: String(w.isi ?? "").slice(0, 1000) }))
      : null,
  };
  const { j, error, kode } = await panggil(k, muatan);
  // PIN sudah diganti atau akun dinonaktifkan.
  if (kode === "akses") return Response.json({ error: "Sesi berakhir. Masuk lagi dengan PIN-mu." }, { status: 401 });
  if (!j) return Response.json({ error }, { status: 502 });
  return Response.json({ days: (j.days ?? []).map(bersihLog).filter(ada), settings: bersihSettings(j.settings), sidik: j.sidik, usang: !(j.versi >= 3) });
}
