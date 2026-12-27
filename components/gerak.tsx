"use client";
import { useReducedMotionConfig } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ADEGAN, PERAGA, TANAH, type IdAdegan, type IdMonster, type IdPahlawan, type IdPeraga } from "@/lib/aset";
import { useTampilan } from "@/lib/tampilan";

export type Aksi = "diam" | "serang" | "kena" | "kalah" | "menang" | "istirahat";
/** Jumlah frame dan lama tiap gerakan. */
const GERAK = { diam: [10, 1.1], serang: [12, 0.9], kena: [6, 0.45], kalah: [10, 0.9] } as const;

const siap = new Set<string>();
/** Memuat strip lebih dulu supaya pergantian gerakan tidak berkedip. */
export function muat(src: string, lalu?: () => void) {
  if (siap.has(src)) { lalu?.(); return; }
  const i = new Image();
  i.onload = () => { siap.add(src); lalu?.(); };
  i.src = src;
}

/** Apakah tokoh boleh bergerak: mengikuti pilihan di Atur dan setelan perangkat. */
export function useHidup() {
  const { tokoh } = useTampilan(), diam = useReducedMotionConfig();
  return { hidup: tokoh === "hidup" && !diam, tampak: tokoh !== "tanpa" };
}

/** Tokoh yang bergerak. Gerakan sekali jalan berhenti di frame terakhir lalu memanggil onSelesai. */
export function Tokoh({ jenis, id, aksi = "diam", balik, className = "", label, onSelesai }: {
  jenis: "pahlawan" | "monster"; id: IdPahlawan | IdMonster; aksi?: Aksi; balik?: boolean; className?: string; label?: string; onSelesai?: () => void;
}) {
  const { hidup, tampak } = useHidup();
  const strip = aksi in GERAK, [n, d] = GERAK[strip ? (aksi as keyof typeof GERAK) : "diam"];
  const src = `/aset/${jenis}/${id}/${aksi}.webp`;
  const [ada, setAda] = useState("");
  useEffect(() => { let b = false; if (strip && hidup) muat(src, () => !b && setAda(src)); return () => { b = true; }; }, [src, strip, hidup]);
  // Tanpa animasi, tetap beri tahu bahwa gerakannya selesai.
  const selesai = useRef(onSelesai);
  useEffect(() => { selesai.current = onSelesai; });
  useEffect(() => { if (hidup || aksi === "diam" || !strip) return; const t = setTimeout(() => selesai.current?.(), 500); return () => clearTimeout(t); }, [hidup, aksi, strip]);
  if (!tampak) return null;
  const tanah = (jenis === "pahlawan" ? TANAH.pahlawan : TANAH.monster)[id as never] as number;
  const gaya = { "--turun": `${(1 - tanah) * 100}%` } as CSSProperties;
  const pose = aksi === "kena" ? "diam" : aksi;
  const aria = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  if (!strip || !hidup || ada !== src) return (
    // eslint-disable-next-line @next/next/no-img-element
    <span className={`tokoh ${balik ? "balik" : ""} ${className}`} style={gaya} {...aria}><img src={`/aset/${jenis}/${id}/pose-${pose}.webp`} alt="" decoding="async" draggable={false} /></span>
  );
  return (
    <span className={`tokoh ${balik ? "balik" : ""} ${className}`} style={gaya} {...aria}>
      <span className="rg-jendela"><i key={src} className={`rg-gerak ${aksi === "diam" ? "" : "sekali"}`} style={{ backgroundImage: `url(${src})`, "--n": n, "--dur": `${d}s` } as CSSProperties} onAnimationEnd={() => selesai.current?.()} /></span>
    </span>
  );
}

/** Peraga latihan: ksatria yang mengulang gerakan. `bingkai` menampilkan satu frame saja. */
export function GerakLatihan({ id, durasi = 1.6, jalan = true, bingkai, balik, className = "", onUlang }: {
  id: IdPeraga; durasi?: number; jalan?: boolean; bingkai?: number; balik?: boolean; className?: string; onUlang?: () => void;
}) {
  const { hidup } = useHidup(), src = `/aset/latihan/${id}.webp`;
  const [ada, setAda] = useState("");
  useEffect(() => { let b = false; muat(src, () => !b && setAda(src)); return () => { b = true; }; }, [src]);
  const satu = bingkai !== undefined;
  return (
    <span className={`peraga ${balik ? "balik" : ""} ${className}`} role="img" aria-label={`Peraga ${PERAGA[id]}`}>
      {ada === src && (hidup || satu)
        ? <span className="rg-jendela"><i key={src} className={satu ? "rg-gerak satu" : "rg-gerak"} onAnimationIteration={onUlang}
            style={{ backgroundImage: `url(${src})`, "--n": 12, "--dur": `${durasi}s`, animationPlayState: jalan ? "running" : "paused", ...(satu ? { transform: `translateX(${(-bingkai / 12) * 100}%)` } : {}) } as CSSProperties} /></span>
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={`/aset/latihan/pose-${id}.webp`} alt="" decoding="async" draggable={false} />}
    </span>
  );
}

const DALAM = [6, 14, 24, 38, 56];
/** Pemandangan lima lapis. Bergeser pelan mengikuti penunjuk; `kosong` membuang tokoh bawaannya. */
export function Adegan({ id, kosong, bara }: { id: IdAdegan; kosong?: boolean; bara?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), { latar } = useTampilan(), diam = useReducedMotionConfig();
  const hidup = latar === "hidup" && !diam;
  useEffect(() => {
    const el = ref.current;
    if (!hidup || !el || !matchMedia("(hover: hover)").matches) return;
    let r = 0;
    const f = (e: PointerEvent) => { cancelAnimationFrame(r); r = requestAnimationFrame(() => el.style.setProperty("--px", String(e.clientX / innerWidth - 0.5))); };
    window.addEventListener("pointermove", f, { passive: true });
    return () => { cancelAnimationFrame(r); window.removeEventListener("pointermove", f); };
  }, [hidup, id]);
  if (latar === "tanpa") return <div className="adegan polos" aria-hidden />;
  return (
    <div className={`adegan ${hidup ? "hidup" : ""}`} ref={ref} aria-hidden>
      {DALAM.map((d, i) => (kosong && i === 3 ? null
        // eslint-disable-next-line @next/next/no-img-element
        : <img key={id + i} className={`lapis-${i}`} src={`/aset/adegan/${id}-${i}.webp`} alt="" style={{ "--d": d } as CSSProperties} decoding="async" draggable={false} />))}
      {bara && hidup && <span className="bara">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 8) % 96}%`, animationDelay: `${-i * 0.9}s`, animationDuration: `${6 + (i % 5)}s` }} />)}</span>}
    </div>
  );
}
export const namaAdegan = (id: IdAdegan) => ADEGAN[id].nama;
