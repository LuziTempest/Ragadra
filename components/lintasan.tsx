"use client";
import { animate, useReducedMotionConfig } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Rpg, type NamaIkon } from "./ikon";

const JALUR = "M52 214 C 120 236, 150 176, 104 142 S 96 78, 176 96 S 204 196, 268 190 S 338 128, 306 100 S 322 52, 352 56";
const POHON = [[24, 150, 30], [150, 214, 28], [172, 40, 26], [224, 128, 26], [376, 190, 32], [336, 212, 26], [20, 60, 26], [148, 132, 22]];
const GUNUNG = [[258, 2, 58], [220, 14, 40]];

/** Peta perjalanan: tenda di kiri bawah, monster minggu ini di kanan atas, satu titik untuk setiap baris quest. */
export function PetaQuest({ langkah, selesai, pahlawan, tujuan, warna, istirahat, children, label }: {
  langkah: number; selesai: number; pahlawan: NamaIkon; tujuan: NamaIkon; warna: string; istirahat?: boolean; children?: React.ReactNode; label: string;
}) {
  const path = useRef<SVGPathElement>(null), jejak = useRef<SVGPathElement>(null), hero = useRef<SVGGElement>(null), kini = useRef(0);
  const [titik, setTitik] = useState<{ x: number; y: number }[]>([]);
  const diam = useReducedMotionConfig();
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
      hero.current?.setAttribute("transform", `translate(${q.x} ${q.y - 14 - Math.abs(Math.sin(v * langkah * Math.PI)) * 9})`);
    };
    if (diam) { gambar(target); return; }
    const a = animate(kini.current, target, { duration: 0.75, ease: [0.4, 0, 0.2, 1], onUpdate: gambar });
    return () => a.stop();
  }, [target, langkah, diam]);

  return (
    <div className="peta-quest">
      <svg className="dunia" viewBox="0 0 400 256" role="img" aria-label={label}>
        <path d="M0 176 Q70 150 140 186 T300 170 T400 186 V256 H0Z" fill="var(--tanah2)" />
        <path d="M400 116 Q350 134 330 160 T262 256" fill="none" stroke="#4f7f9c" strokeWidth="13" opacity=".5" />
        <g color="var(--batu)">{GUNUNG.map(([x, y, w]) => <svg key={x} x={x} y={y} width={w} height={w}><Rpg n="gunung" size={w} /></svg>)}</g>
        <g color="var(--pohon)">{POHON.map(([x, y, w]) => <svg key={`${x}${y}`} x={x - w / 2} y={y - w} width={w} height={w}><Rpg n="pinus" size={w} /></svg>)}</g>
        <path ref={path} d={JALUR} fill="none" stroke="var(--bg)" strokeOpacity=".55" strokeWidth="9" strokeLinecap="round" />
        <path d={JALUR} fill="none" stroke="var(--ink2)" strokeWidth="2.5" strokeDasharray="1 8" strokeLinecap="round" />
        {!istirahat && <path ref={jejak} d={JALUR} fill="none" stroke="var(--cahaya)" strokeWidth="5" strokeLinecap="round" style={{ opacity: 0 }} />}
        <svg x="12" y="196" width="46" height="46" color="var(--ink)"><Rpg n="tenda" size={46} /></svg>
        {!istirahat && titik.map((t, i) => (
          <rect key={i} x={t.x - 6} y={t.y - 6} width="12" height="12" transform={`rotate(45 ${t.x} ${t.y})`} fill={i < selesai ? "var(--cahaya)" : "var(--surface)"} stroke="var(--emas-tua)" strokeWidth="2" style={{ transition: "fill .4s .3s" }} />
        ))}
        <g className={target === 1 && !istirahat ? "tumbang" : ""} style={{ transition: "opacity .5s .5s" }}>
          <circle cx="360" cy="46" r="31" fill="var(--bg)" stroke="var(--merah)" strokeWidth="2.5" />
          <svg x="337" y="23" width="46" height="46" color={warna}><Rpg n={tujuan} size={46} /></svg>
        </g>
        {istirahat ? (
          <g key="kemah">
            <rect width="400" height="256" fill="#140a1f" opacity=".6" />
            <circle cx="200" cy="176" r="86" fill="#f2a53a" opacity=".16" />
            <circle cx="200" cy="184" r="52" fill="#f2a53a" opacity=".2" />
            {[[40, 90], [120, 50], [236, 60], [318, 100], [92, 24], [370, 120]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill="#f5e6d3" />)}
            <svg x="262" y="18" width="44" height="44" color="#d9c4f5"><Rpg n="bulan" size={44} /></svg>
            <svg x="158" y="140" width="84" height="84" color="#f2b14a"><g className="unggun"><Rpg n="apiUnggun" size={84} /></g></svg>
            <svg x="88" y="166" width="54" height="54" color="#f5e6d3"><Rpg n={pahlawan} size={54} /></svg>
            <svg x="262" y="164" width="60" height="60" color="#cdb89a"><Rpg n="tenda" size={60} /></svg>
          </g>
        ) : (
          <g key="hero" ref={hero}>
            <circle r="19" fill="var(--surface)" stroke="var(--cahaya)" strokeWidth="2.5" />
            <svg x="-13" y="-13" width="26" height="26" color="var(--ink)"><Rpg n={pahlawan} size={26} /></svg>
          </g>
        )}
      </svg>
      {children && <div className="papan">{children}</div>}
    </div>
  );
}
