import { alamat, buatPin, HASIL, konfigurasi, LAMA, panggil, pasangSesi, sidikPin } from "@/lib/server";

export const maxDuration = 60;
const EMAIL = /^[^\s@<>,;:"'()[\]\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** Dua langkah: "kirim" mengirim kode ke email, "cek" memeriksa kode lalu membuat PIN baru. */
export async function POST(req: Request) {
  const k = konfigurasi();
  if (!k || "masalah" in k) return Response.json({ error: "Belum disambungkan." }, { status: 503 });
  const b = await req.json().catch(() => null);
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : "";
  if (email.length > 100 || !EMAIL.test(email)) return Response.json({ error: "Alamat email belum benar." }, { status: 400 });

  if (b.langkah === "kirim") {
    const { j, error } = await panggil(k, { aksi: "kirim", ip: alamat(req), email });
    if (!j) return Response.json({ error }, { status: 502 });
    if (!(j.versi >= 3)) return Response.json({ error: LAMA }, { status: 503 });
    if (j.hasil !== "terkirim") return Response.json({ error: HASIL[j.hasil] ?? "Kode gagal dikirim." }, { status: 429 });
    return Response.json({ ok: true });
  }

  const kode = String(b.kode ?? "").replace(/\D/g, "");
  if (b.langkah !== "cek" || kode.length !== 6) return Response.json({ error: "Kode terdiri dari 6 angka." }, { status: 400 });
  const pin = buatPin();
  const { j, error } = await panggil(k, { aksi: "cek", email, kode, nama: typeof b.nama === "string" ? b.nama.trim().slice(0, 40) : "", sidik: sidikPin(k, pin) });
  if (!j) return Response.json({ error }, { status: 502 });
  if (j.hasil !== "masuk") return Response.json({ error: HASIL[j.hasil] ?? "Kode gagal diperiksa.", ulang: j.hasil === "kedaluwarsa" }, { status: 401 });
  await pasangSesi(k, j.akun);
  return Response.json({ pin, lama: !!j.lama, akun: { id: j.akun.id, nama: j.akun.nama, email: j.akun.email } });
}
