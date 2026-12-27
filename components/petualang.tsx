"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Dialog, Kertas } from "./kecil";
import { Ikon } from "./ikon";
import { Laga, type Pukulan } from "./laga";
import { Adegan, Tokoh } from "./gerak";
import type { IdAdegan, IdMonster, IdPahlawan } from "@/lib/aset";
import { jenisHari } from "@/lib/engine";
import { useApp } from "@/lib/store";
import { EMAS, PAHLAWAN, XP, hitungGelarBaru, type Bos } from "@/lib/rpg";

export function Bilah({ nilai, label, hp }: { nilai: number; label: string; hp?: boolean }) {
  return <div className={`bilah ${hp ? "hp" : ""}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(nilai * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, nilai))})` }} /></div>;
}
export const Koin = ({ n }: { n: number }) => <span className="koin num"><Ikon n="koin" size="1.25em" /><span>{n.toLocaleString("id-ID")}<span className="sr"> emas</span></span></span>;

/** Kartu ringkas di navigasi. */
export function KartuHero() {
  const { settings: s, rpg } = useApp();
  return (
    <Link href="/hadiah" className="hero" aria-label={`Level ${rpg.level}, ${rpg.gelar}, ${rpg.emas} emas. Buka hadiah`}>
      <span className="atas-hero"><Avatar id={s.pahlawan} level={rpg.level} size={58} /><span><b>{s.nama || PAHLAWAN[s.pahlawan].tokoh}</b><br /><small>Level {rpg.level}, {rpg.gelar}</small></span></span>
      <span className="baris num"><span>{rpg.sisa}/{rpg.perlu} XP</span><Koin n={rpg.emas} /></span>
      <Bilah nilai={rpg.sisa / rpg.perlu} label="XP menuju level berikutnya" />
    </Link>
  );
}

/** Foto pahlawan dalam cincin. Cincinnya berganti di level 5 dan 12. */
export function Avatar({ id, level, size = 48 }: { id: IdPahlawan; level: number; size?: number | string }) {
  const cincin = level >= 12 ? "emas" : level >= 5 ? "perak" : "perunggu";
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="avatar" style={{ width: size, "--cincin": `url(/aset/bingkai/cincin-${cincin}.svg)` } as CSSProperties} aria-hidden><img src={`/aset/pahlawan/${id}/avatar.webp`} alt="" draggable={false} /></span>;
}
/** Kepala monster dalam lingkaran. */
export function FotoMonster({ id, size = 64 }: { id: IdMonster; size?: number | string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="avatar monster" style={{ width: size }} aria-hidden><img src={`/aset/monster/${id}/avatar.webp`} alt="" draggable={false} loading="lazy" /></span>;
}

/** Duel minggu ini. Setiap centang membuat pahlawan menyerang. */
export function KartuBos({ bos, lewat, adegan }: { bos: Bos; lewat?: boolean; adegan: IdAdegan }) {
  const { rpg, sentuh, settings: s, logs, today } = useApp();
  const lalu = useRef({ xp: rpg.xp, hp: bos.hp, mulai: bos.mulai }), [pukulan, setPukulan] = useState<Pukulan | null>(null);
  useEffect(() => {
    const a = lalu.current;
    lalu.current = { xp: rpg.xp, hp: bos.hp, mulai: bos.mulai };
    if (a.mulai !== bos.mulai || rpg.xp <= a.xp || Date.now() - sentuh.current > 1500 || a.hp <= 0) return;
    setPukulan({ id: Date.now(), hp: bos.hp, teks: a.hp > bos.hp ? `-${a.hp - bos.hp}` : `+${rpg.xp - a.xp} XP` });
  }, [rpg.xp, bos.hp, bos.mulai, sentuh]);
  const m = bos.monster, kemah = !lewat && jenisHari(s, logs, today) === "istirahat" && !bos.kalah;
  return (
    <>
      <Laga hero={s.pahlawan} namaHero={s.nama || PAHLAWAN[s.pahlawan].tokoh} monster={m.id} namaMonster={`${m.nama}${bos.peringkat > 1 ? ` tingkat ${bos.peringkat}` : ""}`} hp={bos.hp} maks={bos.maks} adegan={adegan} pukulan={pukulan} istirahat={kemah} />
      <p className="muted">{bos.kalah ? `Kalah! Kamu dapat ${EMAS.bos} emas dan ${XP.bos} XP.${lewat ? "" : " Monster baru muncul hari Senin."}` : lewat ? `Lolos dengan HP ${bos.hp}.` : `${m.kisah} Tiap hari yang tuntas, termasuk istirahat, menyerang 20.`}</p>
    </>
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
    // Tunggu duelnya selesai dulu.
    if (b.length) setTimeout(() => { setBesar(b); setPesta((x) => x + 1); }, 1700);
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
          {toast && <motion.div key={toast.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.3 }}><span>+{toast.xp} XP</span>{toast.emas > 0 && <span className="koin"><Ikon n="koin" size={22} />+{toast.emas}</span>}</motion.div>}
        </AnimatePresence>
      </div>
      {k && (
        <Dialog key={k.jenis} judul={k.jenis === "level" ? `Level ${k.level}` : "Monster dikalahkan"} tutup={() => setBesar(besar.slice(1))}>
          <div className="menang">
            <div className="layar malam"><Adegan id={k.jenis === "level" ? "gerbang-naga" : "arena"} kosong bara /><Tokoh jenis="pahlawan" id={s.pahlawan} aksi="menang" balik className={k.jenis === "bos" ? "kiri" : ""} />{k.jenis === "bos" && m && <Tokoh jenis="monster" id={m.id} aksi="kalah" className="kanan" />}</div>
            <p>{k.jenis === "level" ? (hitungGelarBaru(k.level) ? `Gelar baru: ${rpg.gelar}.` : `Tenagamu bertambah, ${rpg.gelar}. Lanjutkan petualangannya.`) : `${m?.nama} tumbang oleh ketekunanmu minggu ini.`}</p>
            <Koin n={k.jenis === "level" ? EMAS.level : EMAS.bos} />
            <button className="btn utama" onClick={() => setBesar(besar.slice(1))}>Ambil hadiah</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
