import { konfigurasi, LAMA, panggil, sesi } from "@/lib/server";

export const maxDuration = 60;

/** Khusus pemilik: melihat anggota, memblokir, dan membuka atau menutup pendaftaran. */
export async function POST(req: Request) {
  const k = konfigurasi();
  if (!k || "masalah" in k) return Response.json({ error: "Belum disambungkan." }, { status: 503 });
  if ((await sesi(k))?.id !== "pemilik") return Response.json({ error: "Khusus pengelola." }, { status: 403 });
  const b = (await req.json().catch(() => null)) ?? {};
  const { j, error } = await panggil(k, {
    aksi: "anggota",
    pendaftaran: b.pendaftaran === "buka" || b.pendaftaran === "tutup" ? b.pendaftaran : null,
    id: typeof b.id === "string" ? b.id.slice(0, 30) : null, aktif: b.aktif === true,
  });
  if (!j) return Response.json({ error }, { status: 502 });
  if (!(j.versi >= 3)) return Response.json({ error: LAMA }, { status: 503 });
  return Response.json({ dibuka: j.dibuka, maks: j.maks, anggota: j.anggota });
}
