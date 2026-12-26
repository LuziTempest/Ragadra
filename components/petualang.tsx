"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Dialog, Kertas } from "./kecil";
import { Rpg } from "./ikon";
import { useApp } from "@/lib/store";
import { EMAS, PAHLAWAN, XP, hitungGelarBaru, type Bos } from "@/lib/rpg";

export function Bilah({ nilai, label, hp }: { nilai: number; label: string; hp?: boolean }) {
  return <div className={`bilah ${hp ? "hp" : ""}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(nilai * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, nilai))})` }} /></div>;
}
export const Koin = ({ n }: { n: number }) => <span className="koin num"><Rpg n="koin" size="1.25em" /><span>{n.toLocaleString("id-ID")}<span className="sr"> emas</span></span></span>;

/** Kartu ringkas di navigasi. */
export function KartuHero() {
  const { settings: s, rpg } = useApp();
  return (
    <Link href="/hadiah" className="hero" aria-label={`Level ${rpg.level}, ${rpg.gelar}, ${rpg.emas} emas. Buka hadiah`}>
      <span className="atas-hero"><span className="lingkar"><Rpg n={s.pahlawan} size="66%" /></span><span><b>{s.nama || PAHLAWAN[s.pahlawan].nama}</b><br /><small>Level {rpg.level}, {rpg.gelar}</small></span></span>
      <span className="baris num"><span>{rpg.sisa}/{rpg.perlu} XP</span><Koin n={rpg.emas} /></span>
      <Bilah nilai={rpg.sisa / rpg.perlu} label="XP menuju level berikutnya" />
    </Link>
  );
}

export function KartuBos({ bos, lewat }: { bos: Bos; lewat?: boolean }) {
  const m = bos.monster, kena = useRef(bos.hp), [guncang, setGuncang] = useState(0);
  useEffect(() => { if (bos.hp < kena.current) setGuncang((x) => x + 1); kena.current = bos.hp; }, [bos.hp]);
  return (
    <div className="bos">
      <motion.span key={guncang} className="lingkar" style={{ color: m.warna, borderColor: "var(--merah)" }} animate={guncang ? { x: [0, -8, 7, -5, 3, 0], rotate: [0, -5, 4, -2, 0, 0] } : {}} transition={{ duration: 0.45 }}>
        <Rpg n={m.id} size="68%" className={bos.kalah ? "tumbang" : ""} />
      </motion.span>
      <div>
        <h3>{m.nama}{bos.peringkat > 1 ? ` tingkat ${bos.peringkat}` : ""}</h3>
        <p className="muted">{bos.kalah ? `Kalah! Kamu dapat ${EMAS.bos} emas dan ${XP.bos} XP.` : m.kisah}</p>
        <Bilah hp nilai={bos.hp / bos.maks} label={`HP ${m.nama}`} />
        <p className="num">{bos.kalah ? "Monster baru muncul hari Senin." : lewat ? `Lolos dengan HP ${bos.hp}.` : `HP ${bos.hp}/${bos.maks}. Tiap hari yang tuntas, termasuk istirahat, menyerang 20.`}</p>
      </div>
    </div>
  );
}

/** Kabar hadiah setelah tindakan pengguna: tambahan XP, naik level, monster kalah. */
export function Kabar() {
  const { rpg, sentuh, settings: s } = useApp();
  const lalu = useRef(rpg);
  const [toast, setToast] = useState<{ id: number; xp: number; emas: number } | null>(null);
  const [besar, setBesar] = useState<{ jenis: "level" | "bos"; level: number }[]>([]);
  const [pesta, setPesta] = useState(0);
  useEffect(() => {
    const a = lalu.current;
    lalu.current = rpg;
    if (a === rpg || Date.now() - sentuh.current > 1500 || rpg.xp <= a.xp) return;
    setToast({ id: Date.now(), xp: rpg.xp - a.xp, emas: Math.max(0, rpg.emas - a.emas) });
    const b: typeof besar = [];
    if (rpg.menang.length > a.menang.length) b.push({ jenis: "bos", level: rpg.level });
    if (rpg.level > a.level) b.push({ jenis: "level", level: rpg.level });
    if (b.length) { setBesar(b); setPesta((x) => x + 1); }
  }, [rpg, sentuh]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1900);
    return () => clearTimeout(t);
  }, [toast]);
  const k = besar[0], m = rpg.menang.at(-1)?.monster;
  return (
    <>
      <Kertas tampil={pesta} />
      <div className="kabar" role="status">
        <AnimatePresence mode="popLayout">
          {toast && <motion.div key={toast.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.3 }}><span>+{toast.xp} XP</span>{toast.emas > 0 && <span className="koin"><Rpg n="koin" size={22} />+{toast.emas}</span>}</motion.div>}
        </AnimatePresence>
      </div>
      {k && (
        <Dialog key={k.jenis} judul={k.jenis === "level" ? `Level ${k.level}` : "Monster dikalahkan"} tutup={() => setBesar(besar.slice(1))}>
          <div className="menang">
            <motion.span className="lingkar" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} style={k.jenis === "bos" ? { color: m?.warna } : undefined}><Rpg n={k.jenis === "level" ? s.pahlawan : m?.id ?? "tengkorak"} size="68%" /></motion.span>
            <p>{k.jenis === "level" ? (hitungGelarBaru(k.level) ? `Gelar baru: ${rpg.gelar}.` : `Tenagamu bertambah, ${rpg.gelar}. Lanjutkan petualangannya.`) : `${m?.nama} tumbang oleh ketekunanmu minggu ini.`}</p>
            <Koin n={k.jenis === "level" ? EMAS.level : EMAS.bos} />
            <button className="btn utama" onClick={() => setBesar(besar.slice(1))}>Ambil hadiah</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
