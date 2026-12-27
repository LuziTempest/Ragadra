"use client";
import type { CSSProperties } from "react";
import { BENDA, TANAH, type NamaIkon } from "@/lib/aset";
import { useTampilan } from "@/lib/tampilan";

export type { NamaIkon };

const gambar = (n: string) =>
  n in BENDA ? `/aset/benda/${n}.webp`
  : n in TANAH.pahlawan ? `/aset/pahlawan/${n}/avatar.webp`
  : n in TANAH.monster ? `/aset/monster/${n}/avatar.webp`
  : `/aset/latihan/pose-${n.replace("latihan-", "")}.webp`;

/** Satu elemen kecil. Berwarna atau satu warna mengikuti pilihan di Atur; `polos` selalu satu warna. */
export function Ikon({ n, size = 24, polos, className = "", style }: { n: NamaIkon; size?: number | string; polos?: boolean; className?: string; style?: CSSProperties }) {
  const { ikon } = useTampilan();
  if (polos || ikon === "satu") return <span aria-hidden className={`ikon-polos ${className}`} style={{ width: size, height: size, "--src": `url(/aset/ikon/${n}.svg)`, ...style } as CSSProperties} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={gambar(n)} alt="" width={typeof size === "number" ? size : undefined} height={typeof size === "number" ? size : undefined} className={`ikon-warna ${className}`} style={{ width: size, height: size, ...style }} loading="lazy" decoding="async" draggable={false} />;
}
