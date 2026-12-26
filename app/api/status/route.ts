import { konfigurasi, sesi } from "@/lib/server";

export async function GET() {
  const k = konfigurasi();
  if (!k) return Response.json({ sheets: false });
  if ("masalah" in k) return Response.json({ sheets: false, masalah: k.masalah });
  const a = await sesi(k);
  return Response.json({ sheets: true, masuk: !!a, akun: a && { id: a.id, nama: a.nama, email: a.email } });
}
