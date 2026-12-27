"use client";
import { LoaderCircle } from "lucide-react";
import { motion, useReducedMotionConfig } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Adegan, GerakLatihan, Tokoh } from "./gerak";
import { Ikon, type NamaIkon } from "./ikon";
import { tempo } from "./peraga";
import { PERAGA, type IdPeraga } from "@/lib/aset";
import { diffDays, durasi, hari, itemLatihan } from "@/lib/engine";
import { KISAH, PAHLAWAN, type Pahlawan } from "@/lib/rpg";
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
  { ikon: "pedang-silang", judul: "Quest harian", isi: "Workout rumahan, kalistenik, jogging, dan shadow boxing. Targetnya naik mengikuti kemampuanmu.", nada: "emas" },
  { ikon: "tengkorak-mahkota", judul: "Monster mingguan", isi: "Setiap hari yang tuntas adalah satu serangan. Lima hari cukup untuk menumbangkannya.", nada: "merah" },
  { ikon: "peti-terbuka", judul: "Emas jadi hadiah", isi: "Tukar emas dengan hadiah yang kamu tentukan sendiri, dari nonton film sampai sepatu baru.", nada: "hijau" },
  { ikon: "api-unggun", judul: "Istirahat dihitung", isi: "Berkemah seharian tetap memberi XP. Rentetanmu tidak putus karena kamu lelah.", nada: "ungu" },
];

const CONTOH: IdPeraga[] = ["push-up", "squat", "jogging", "shadow-boxing", "jumping-jack", "pull-up"];
/** Pahlawan yang memperagakan jurusnya saat disentuh. */
function Penampil({ id }: { id: Pahlawan }) {
  const [serang, setSerang] = useState(false);
  return (
    <li><button type="button" onClick={() => setSerang(true)} onMouseEnter={() => setSerang(true)} aria-label={`${PAHLAWAN[id].tokoh}, ${PAHLAWAN[id].nama}. Lihat jurusnya`}>
      <Tokoh jenis="pahlawan" id={id} aksi={serang ? "serang" : "diam"} onSelesai={() => setSerang(false)} /><b>{PAHLAWAN[id].tokoh}</b><small>{PAHLAWAN[id].nama}</small></button></li>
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
    <div className="sambutan malam">
      <header className="kelir">
        <Adegan id="gerbang-naga" bara />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="merek"><img src="/ikon-192.png" alt="" width={46} height={46} />Ragadra</div>
        <motion.div className="ucapan" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
          <h1>{kenal && jam !== null ? `Selamat ${waktu(jam)}${nama ? `, ${nama}` : ", petualang"}` : "Selamat datang di Ragadra"}</h1>
          <p className="pembuka">{kenal ? (istirahat ? SALAM_ISTIRAHAT : SALAM[ke]) : "Latihan di rumah, dijalani seperti petualangan RPG. Kerjakan quest harian, kalahkan monster, dan kumpulkan emas untuk hadiahmu sendiri."}</p>
          {kenal && log && rpg && (
            <ul className="bekal">
              <li><Ikon n={KISAH[log.type].ikon} size={46} /><span><b>{KISAH[log.type].judul}</b>{istirahat ? "Waktunya berkemah" : selesai ? `${selesai} dari ${itemLatihan(log).length} langkah selesai` : `Sekitar ${durasi(s, log)} menit`}</span></li>
              <li><Ikon n={rpg.bos.monster.id} size={46} /><span><b>{rpg.bos.monster.nama}</b>{rpg.bos.kalah ? "Sudah dikalahkan" : `HP ${rpg.bos.hp} dari ${rpg.bos.maks}`}</span></li>
              <li><Ikon n="api" size={46} /><span><b>{rpg.rentet.kini} hari beruntun</b>Level {rpg.level}, {rpg.gelar}</span></li>
            </ul>
          )}
          <div className="baris">
            <button className="btn utama besar" onClick={mulai} disabled={!siap}>{siap ? <Ikon n="pedang-silang" size={28} /> : <LoaderCircle size={20} className="putar" aria-hidden />}{kunci ? "Mulai dan masuk" : "Mulai"}</button>
            {kunci && <button className="btn besar" onClick={daftar}>Buat PIN baru</button>}
          </div>
        </motion.div>
      </header>

      <section className="cara-main" aria-labelledby="cara">
        <h2 id="cara">Cara bermain</h2>
        <ul>{CARA.map((c) => <li key={c.judul} className={`nada-${c.nada}`}><Ikon n={c.ikon} size={96} /><h3>{c.judul}</h3><p>{c.isi}</p></li>)}</ul>
      </section>
      <section className="barisan" aria-labelledby="tokoh">
        <h2 id="tokoh">Pilih pahlawanmu</h2>
        <p>Delapan petualang siap menemani. Kamu bisa menggantinya kapan saja.</p>
        <ul>{(Object.keys(PAHLAWAN) as Pahlawan[]).map((p) => <Penampil key={p} id={p} />)}</ul>
      </section>
      <section className="barisan gerakan" aria-labelledby="gerakan">
        <h2 id="gerakan">Setiap latihan diperagakan</h2>
        <p>Dua puluh dua gerakan dengan tempo yang bisa kamu atur, lengkap dengan hitungan set dan jeda.</p>
        <ul>{CONTOH.map((g) => <li key={g}><GerakLatihan id={g} durasi={tempo(g)} /><b>{PERAGA[g]}</b></li>)}</ul>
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
      transition={fase === "tutup" ? { duration: 0.4, ease: [0.5, 0, 0.8, 0.4] } : { duration: 0.75, delay: 0.08, ease: [0.6, 0, 0.2, 1] }}><i /><i /><span /></motion.div>
  );
  return { lewat, pintu: fase && <div className="pintu" aria-hidden="true">{daun("kiri")}{daun("kanan")}</div> };
}
