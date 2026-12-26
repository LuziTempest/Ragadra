import { cookies } from "next/headers";
import { buatToken, COOKIE, konfigurasi, samaPin, UMUR } from "@/lib/server";

export async function POST(req: Request) {
  const k = konfigurasi();
  if (!k || "masalah" in k) return Response.json({ error: "Belum disambungkan." }, { status: 503 });
  const b = await req.json().catch(() => null);
  if (typeof b?.pin !== "string" || !samaPin(b.pin, k.pin)) {
    await new Promise((r) => setTimeout(r, 1000)); // memperlambat tebak-tebakan
    return Response.json({ error: "Kata sandi salah." }, { status: 401 });
  }
  (await cookies()).set(COOKIE, buatToken(k), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: UMUR });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
