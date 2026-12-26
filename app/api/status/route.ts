import { konfigurasi, sudahMasuk } from "@/lib/server";

export async function GET() {
  const k = konfigurasi();
  if (!k) return Response.json({ sheets: false });
  if ("masalah" in k) return Response.json({ sheets: false, masalah: k.masalah });
  return Response.json({ sheets: true, masuk: await sudahMasuk(k) });
}
