import { cookies } from "next/headers";
import { alamat, COOKIE, HASIL, konfigurasi, panggil, pasangSesi, sama, sidikPin } from "@/lib/server";

export const maxDuration = 60;

export async function POST(req: Request) {
  const k = konfigurasi();
  if (!k || "masalah" in k) return Response.json({ error: "Belum disambungkan." }, { status: 503 });
  const b = await req.json().catch(() => null);
  const pin = typeof b?.pin === "string" ? b.pin.trim().slice(0, 200) : "";
  if (!pin) return Response.json({ error: "Isi PIN dulu." }, { status: 400 });
  const pemilik = sama(pin, k.pin);
  const { j, error } = await panggil(k, { aksi: "masuk", ip: alamat(req), pemilik, sidik: pemilik ? null : sidikPin(k, pin) });
  if (!j) return Response.json({ error }, { status: 502 });

  // Skrip lama belum mengenal akun: hanya pemilik yang bisa masuk, dengan jeda saat salah.
  const lama = !(j.versi >= 3);
  if (lama ? pemilik : j.hasil === "masuk") {
    const akun = lama ? { id: "pemilik", nama: "", email: "", kv: "" } : j.akun;
    await pasangSesi(k, akun);
    return Response.json({ akun: { id: akun.id, nama: akun.nama, email: akun.email } });
  }
  await new Promise((r) => setTimeout(r, 1000));
  return Response.json({ error: j.hasil === "salah" || lama ? "PIN salah." : HASIL[j.hasil] ?? "Gagal masuk." }, { status: 401 });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
