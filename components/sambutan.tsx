"use client";
import { LoaderCircle } from "lucide-react";
import { motion, useReducedMotionConfig } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Rpg, type NamaIkon } from "./ikon";
import { diffDays, durasi, hari, itemLatihan } from "@/lib/engine";
import { KISAH } from "@/lib/rpg";
import { useStore } from "@/lib/store";

/** Kalimat pembuka, berganti setiap hari. */
const SALAM = [
  "Gerbang sudah terbuka dan questmu menunggu.",
  "Satu langkah kecil hari ini tetap melukai monster.",
  "Naga tidak dikalahkan dalam semalam. Cukup datang lagi hari ini.",
  "Kastil dibangun satu batu setiap hari. Taruh satu lagi.",
  "Kemarin bolong? Tidak apa-apa. Hari ini cerita baru.",
  "Pelan juga maju. Yang penting berangkat.",
  "Tubuhmu ingat setiap latihan yang kamu selesaikan.",
];
const SALAM_ISTIRAHAT = "Api unggun sudah menyala. Istirahat hari ini juga dihitung.";
const waktu = (j: number) => (j < 4 ? "malam" : j < 11 ? "pagi" : j < 15 ? "siang" : j < 18 ? "sore" : "malam");

const CARA: { ikon: NamaIkon; judul: string; isi: string; nada: string }[] = [
  { ikon: "pedang", judul: "Quest harian", isi: "Workout rumahan, kalistenik, jogging, dan shadow boxing. Targetnya naik mengikuti kemampuanmu.", nada: "emas" },
  { ikon: "naga", judul: "Monster mingguan", isi: "Setiap hari yang tuntas adalah satu serangan. Lima hari cukup untuk menumbangkannya.", nada: "merah" },
  { ikon: "peti", judul: "Emas jadi hadiah", isi: "Tukar emas dengan hadiah yang kamu tentukan sendiri, dari nonton film sampai sepatu baru.", nada: "hijau" },
  { ikon: "apiUnggun", judul: "Istirahat dihitung", isi: "Berkemah seharian tetap memberi XP. Rentetanmu tidak putus karena kamu lelah.", nada: "ungu" },
];

const BINTANG = Array.from({ length: 46 }, (_, i) => [(i * 353) % 1600, (i * 197) % 430, 0.8 + (i % 3) * 0.6] as const);
const HUTAN = [[40, 838, 150], [150, 868, 190], [300, 850, 130], [470, 880, 160], [640, 872, 120], [930, 884, 150], [1090, 862, 120], [1320, 880, 180], [1470, 852, 150], [1570, 876, 170]] as const;

function Pemandangan() {
  const ref = useRef<HTMLDivElement>(null), diam = useReducedMotionConfig();
  useEffect(() => {
    if (diam || !matchMedia("(hover: hover)").matches) return;
    const f = (e: PointerEvent) => { ref.current?.style.setProperty("--px", String(e.clientX / innerWidth - 0.5)); ref.current?.style.setProperty("--py", String(e.clientY / innerHeight - 0.5)); };
    window.addEventListener("pointermove", f, { passive: true });
    return () => window.removeEventListener("pointermove", f);
  }, [diam]);
  return (
    <div className="pemandangan" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice">
        <defs>
          <linearGradient id="langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120a1c" /><stop offset=".55" stopColor="#3a1b22" /><stop offset="1" stopColor="#7a3a1c" /></linearGradient>
          <radialGradient id="cahaya-bulan"><stop offset="0" stopColor="#f2c14e" stopOpacity=".55" /><stop offset="1" stopColor="#f2c14e" stopOpacity="0" /></radialGradient>
          <radialGradient id="cahaya-api"><stop offset="0" stopColor="#f2a53a" stopOpacity=".6" /><stop offset="1" stopColor="#f2a53a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#langit)" />
        {BINTANG.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#f5e6d3" opacity=".7" />)}
        <g className="lapis l1"><circle cx="1190" cy="270" r="330" fill="url(#cahaya-bulan)" /><circle cx="1190" cy="270" r="172" fill="#f0cf8a" /><circle cx="1140" cy="230" r="26" fill="#d9b26a" opacity=".5" /><circle cx="1236" cy="322" r="38" fill="#d9b26a" opacity=".45" /></g>
        <path className="lapis l2" d="M-60 900V650L130 480 250 580 430 390 600 590 740 500 900 640 1060 470 1240 640 1400 500 1680 660V900Z" fill="#33191f" />
        <path className="lapis l2" d="M1060 470l46 48-40 14-38-22z" fill="#8a6a5c" opacity=".55" />
        <path className="lapis l3" d="M-60 900V740Q160 640 400 720T860 706 1240 690 1680 742V900Z" fill="#25121a" />
        <g className="lapis l3" color="#160b10"><svg x="1230" y="496" width="230" height="230"><Rpg n="benteng" size={230} /></svg></g>
        <g className="lapis l1"><g className="naga-terbang"><svg x="985" y="70" width="410" height="410" color="#2a0d10"><Rpg n="wyvern" size={410} /></svg></g></g>
        <path className="lapis l4" d="M-60 900V820Q240 760 560 812T1140 806 1680 816V900Z" fill="#170b0c" />
        <g className="lapis l4" color="#0f0707">{HUTAN.map(([x, y, w]) => <svg key={x} x={x - w / 2} y={y - w + 14} width={w} height={w}><Rpg n="pinus" size={w} /></svg>)}</g>
        <g className="lapis l4"><circle cx="790" cy="800" r="150" fill="url(#cahaya-api)" /><svg x="752" y="752" width="76" height="76" color="#f2b14a"><g className="unggun"><Rpg n="apiUnggun" size={76} /></g></svg><svg x="850" y="752" width="74" height="74" color="#1c0e0c"><Rpg n="tenda" size={74} /></svg></g>
        <rect y="880" x="-60" width="1720" height="40" fill="#120808" />
      </svg>
      <span className="bara">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ right: `${(i * 41) % 92}%`, animationDelay: `${-i * 0.8}s`, animationDuration: `${6 + (i % 5)}s` }} />)}</span>
    </div>
  );
}

/** Halaman selamat datang, muncul setiap kali aplikasi dibuka. */
export function Sambutan({ mulai, daftar }: { mulai: () => void; daftar: () => void }) {
  const { siap, koneksi, settings: s, logs, today, rpg, akun } = useStore();
  const [jam, setJam] = useState<number | null>(null);
  useEffect(() => setJam(new Date().getHours()), []);
  const kunci = siap && koneksi.mode === "kunci", kenal = siap && !kunci && !!s;
  const nama = kenal ? s.nama || akun.nama : "";
  const log = kenal ? hari(s, logs, today) : null, istirahat = log?.type === "istirahat";
  const ke = today ? Math.abs(diffDays("2026-01-01", today)) % SALAM.length : 0;
  const selesai = log ? itemLatihan(log).filter((i) => i.done).length : 0;

  return (
    <div className="sambutan">
      <header className="kelir">
        <Pemandangan />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="merek"><img src="/icon.svg" alt="" width={38} height={38} />Ragadra</div>
        <motion.div className="ucapan" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
          <h1>{kenal && jam !== null ? `Selamat ${waktu(jam)}${nama ? `, ${nama}` : ", petualang"}` : "Selamat datang di Ragadra"}</h1>
          <p className="pembuka">{kenal ? (istirahat ? SALAM_ISTIRAHAT : SALAM[ke]) : "Latihan di rumah, dijalani seperti petualangan RPG. Kerjakan quest harian, kalahkan monster, dan kumpulkan emas untuk hadiahmu sendiri."}</p>
          {kenal && log && rpg && (
            <ul className="bekal">
              <li><Rpg n={KISAH[log.type].ikon} size={30} /><span><b>{KISAH[log.type].judul}</b>{istirahat ? "Waktunya berkemah" : selesai ? `${selesai} dari ${itemLatihan(log).length} langkah selesai` : `Sekitar ${durasi(s, log)} menit`}</span></li>
              <li><Rpg n={rpg.bos.monster.id} size={30} /><span><b>{rpg.bos.monster.nama}</b>{rpg.bos.kalah ? "Sudah dikalahkan" : `HP ${rpg.bos.hp} dari ${rpg.bos.maks}`}</span></li>
              <li><Rpg n="api" size={30} /><span><b>{rpg.rentet.kini} hari beruntun</b>Level {rpg.level}, {rpg.gelar}</span></li>
            </ul>
          )}
          <div className="baris">
            <button className="btn utama besar" onClick={mulai} disabled={!siap}>{siap ? <Rpg n="pedang" size={22} /> : <LoaderCircle size={20} className="putar" aria-hidden />}{kunci ? "Mulai dan masuk" : "Mulai"}</button>
            {kunci && <button className="btn besar" onClick={daftar}>Buat PIN baru</button>}
          </div>
        </motion.div>
      </header>

      <section className="cara-main" aria-labelledby="cara">
        <h2 id="cara">Cara bermain</h2>
        <ul>{CARA.map((c) => <li key={c.judul} className={`nada-${c.nada}`}><span className="lambang"><Rpg n={c.ikon} size={26} /></span><h3>{c.judul}</h3><p>{c.isi}</p></li>)}</ul>
      </section>
      {kunci && (
        <section className="cara-pin" aria-labelledby="pin-baru">
          <div><h2 id="pin-baru">Baru pertama ke sini?</h2><p>Buat PIN-mu sendiri. Progresmu terpisah dari petualang lain.</p></div>
          <ol><li>Isi nama dan email.</li><li>Masukkan kode 6 angka yang dikirim ke emailmu.</li><li>Simpan PIN yang muncul, lalu mulai.</li></ol>
          <button className="btn utama" onClick={daftar}>Buat PIN baru</button>
        </section>
      )}
    </div>
  );
}

/** Dua daun pintu kastil: menutup layar lama, lalu membuka layar baru. */
export function usePintu() {
  const [fase, setFase] = useState<"tutup" | "buka" | null>(null);
  const diam = useReducedMotionConfig(), t = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => t.current.forEach(clearTimeout), []);
  const lewat = useCallback((ganti: () => void) => {
    if (diam) { ganti(); return; }
    setFase("tutup");
    t.current = [setTimeout(() => { ganti(); scrollTo(0, 0); setFase("buka"); }, 480), setTimeout(() => setFase(null), 1350)];
  }, [diam]);
  const daun = (sisi: "kiri" | "kanan") => (
    <motion.div className={`daun ${sisi}`} initial={{ x: sisi === "kiri" ? "-101%" : "101%" }} animate={{ x: fase === "tutup" ? "0%" : sisi === "kiri" ? "-101%" : "101%" }}
      transition={fase === "tutup" ? { duration: 0.4, ease: [0.5, 0, 0.8, 0.4] } : { duration: 0.75, delay: 0.08, ease: [0.6, 0, 0.2, 1] }}><i /><i /><span><Rpg n="nagaPerisai" size={200} /></span></motion.div>
  );
  return { lewat, pintu: fase && <div className="pintu" aria-hidden="true">{daun("kiri")}{daun("kanan")}</div> };
}
