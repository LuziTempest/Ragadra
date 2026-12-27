"use client";
import { Adegan } from "./gerak";
import { Ikon, type NamaIkon } from "./ikon";
import type { IdAdegan } from "@/lib/aset";
import { useTampilan } from "@/lib/tampilan";

export type Nada = "emas" | "merah" | "ungu" | "hijau";

/** Satu segmen halaman: bingkai, lambang, judul, dan tombolnya. Nada membedakan jenis isinya. */
export function Bagian({ judul, ikon, nada = "emas", ket, aksi, lebar, urut, className = "", children }: {
  judul: string; ikon: NamaIkon; nada?: Nada; ket?: string; aksi?: React.ReactNode; lebar?: boolean; urut?: number; className?: string; children: React.ReactNode;
}) {
  return (
    <section className={`bagian nada-${nada} ${lebar ? "lebar" : ""} ${className}`} style={urut ? ({ "--u": urut } as React.CSSProperties) : undefined}>
      <header className="kepala-bagian">
        <span className="lambang"><Ikon n={ikon} size="100%" /></span>
        <div><h2>{judul}</h2>{ket && <p>{ket}</p>}</div>
        {aksi}
      </header>
      <div className="isi-bagian">{children}</div>
    </section>
  );
}

/** Garis ukir yang memisahkan kelompok besar di satu halaman. */
export const Pemisah = () => <div className="pemisah" aria-hidden="true" />;

/** Spanduk pembuka halaman. `ikut` berarti tempatnya boleh diganti dari Atur. */
export function Spanduk({ adegan, ikut, children }: { adegan: IdAdegan; ikut?: boolean; children: React.ReactNode }) {
  const t = useTampilan(), id = ikut && t.adegan !== "ikut" ? t.adegan : adegan;
  return (
    <header className={`spanduk malam ${t.latar === "tanpa" ? "tanpa-latar" : ""}`}>
      <Adegan id={id} bara />
      <div className="isi-spanduk">{children}</div>
    </header>
  );
}
