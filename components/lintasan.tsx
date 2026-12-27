"use client";
import { animate, useReducedMotionConfig } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Adegan, Tokoh } from "./gerak";
import type { IdMonster, IdPahlawan } from "@/lib/aset";

const JALUR = "M92 330C170 356 246 330 232 262C220 208 118 214 142 146C164 92 296 104 318 166C338 226 330 296 402 300C478 302 492 214 470 172C452 130 508 92 566 96";

/** Peta perjalanan: tenda di kiri bawah, gua monster di kanan atas, satu titik untuk setiap baris quest. */
export function PetaQuest({ langkah, selesai, pahlawan, tujuan, istirahat, children, label }: {
  langkah: number; selesai: number; pahlawan: IdPahlawan; tujuan: IdMonster; istirahat?: boolean; children?: React.ReactNode; label: string;
}) {
  if (istirahat) return (
    <div className="peta-quest kemah malam" role="img" aria-label={label}>
      <Adegan id="api-unggun" kosong bara />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tenda" src="/aset/benda/tenda.webp" alt="" />
      <Tokoh jenis="pahlawan" id={pahlawan} aksi="istirahat" balik />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="unggun" src="/aset/benda/api-unggun.webp" alt="" />
      {children && <div className="papan">{children}</div>}
    </div>
  );
  return <Peta {...{ langkah, selesai, pahlawan, tujuan, children, label }} />;
}

function Peta({ langkah, selesai, pahlawan, tujuan, children, label }: { langkah: number; selesai: number; pahlawan: IdPahlawan; tujuan: IdMonster; children?: React.ReactNode; label: string }) {
  const path = useRef<SVGPathElement>(null), jejak = useRef<SVGPathElement>(null), hero = useRef<SVGGElement>(null), kini = useRef(0);
  const [titik, setTitik] = useState<{ x: number; y: number }[]>([]);
  const diam = useReducedMotionConfig(), u = useId();
  const target = langkah ? selesai / langkah : 0;

  useLayoutEffect(() => {
    const p = path.current!, L = p.getTotalLength();
    setTitik(Array.from({ length: Math.max(0, langkah - 1) }, (_, i) => { const q = p.getPointAtLength((L * (i + 1)) / langkah); return { x: q.x, y: q.y }; }));
  }, [langkah]);
  useEffect(() => {
    const p = path.current!, L = p.getTotalLength();
    const gambar = (v: number) => {
      kini.current = v;
      const n = Math.max(0, Math.min(1, v)), q = p.getPointAtLength(n * L);
      if (jejak.current) { jejak.current.style.strokeDasharray = `${n * L} ${L}`; jejak.current.style.opacity = n < 0.004 ? "0" : "1"; }
      hero.current?.setAttribute("transform", `translate(${q.x} ${q.y - 22 - Math.abs(Math.sin(v * langkah * Math.PI)) * 14})`);
    };
    if (diam) { gambar(target); return; }
    const a = animate(kini.current, target, { duration: 0.75, ease: [0.4, 0, 0.2, 1], onUpdate: gambar });
    return () => a.stop();
  }, [target, langkah, diam]);

  return (
    <div className="peta-quest malam">
      <svg className="dunia" viewBox="0 0 680 420" role="img" aria-label={label}>
        <defs><clipPath id={`${u}a`}><circle r="30" /></clipPath><clipPath id={`${u}b`}><circle r="40" /></clipPath></defs>
        <image href="/aset/adegan/peta-quest.webp" width="680" height="420" />
        <path ref={path} d={JALUR} fill="none" />
        <path ref={jejak} d={JALUR} fill="none" stroke="var(--cahaya)" strokeWidth="7" strokeLinecap="round" style={{ opacity: 0 }} />
        {titik.map((t, i) => (
          <rect key={i} x={t.x - 9} y={t.y - 9} width="18" height="18" transform={`rotate(45 ${t.x} ${t.y})`} fill={i < selesai ? "var(--cahaya)" : "#2a1811"} stroke="var(--emas-tua)" strokeWidth="3" style={{ transition: "fill .4s .3s" }} />
        ))}
        <g transform="translate(610 84)" className={target === 1 ? "tumbang" : ""} style={{ transition: "opacity .5s .5s" }}>
          <circle r="42" fill="#1b0f0b" stroke="#c8383a" strokeWidth="4" />
          <image href={`/aset/monster/${tujuan}/avatar.webp`} x="-40" y="-40" width="80" height="80" clipPath={`url(#${u}b)`} />
        </g>
        <g ref={hero} transform="translate(92 308)">
          <path d="M-9 28L0 42L9 28Z" fill="var(--cahaya)" /><circle r="32" fill="#3a2015" stroke="var(--cahaya)" strokeWidth="4" />
          <image href={`/aset/pahlawan/${pahlawan}/avatar.webp`} x="-30" y="-30" width="60" height="60" clipPath={`url(#${u}a)`} />
        </g>
      </svg>
      {children && <div className="papan">{children}</div>}
    </div>
  );
}
