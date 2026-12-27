"use client";
import { CloudAlert, CloudCheck, HardDrive, LoaderCircle } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Daftar, Masuk, TombolKeluar } from "./akun";
import { Ikon, type NamaIkon } from "./ikon";
import { Adegan } from "./gerak";
import { Saklar } from "./kecil";
import { PetaQuest } from "./lintasan";
import { DaftarLuring } from "./pasang";
import { Kabar, KartuHero } from "./petualang";
import { Sambutan, usePintu } from "./sambutan";
import { JADWAL_AWAL } from "@/lib/program";
import { HADIAH_AWAL, PAHLAWAN, type Pahlawan } from "@/lib/rpg";
import { ADEGAN, BANGUNAN, BENDA, PERAGA, TANAH } from "@/lib/aset";
import { Penyedia, useApp, useStore } from "@/lib/store";
import { useTampilan } from "@/lib/tampilan";
import type { Mulai } from "@/lib/types";

const MENU: { href: string; nama: string; ikon: NamaIkon }[] = [
  { href: "/", nama: "Quest", ikon: "pedang-silang" },
  { href: "/jadwal", nama: "Jurnal", ikon: "gulungan" },
  { href: "/progres", nama: "Dasbor", ikon: "kompas" },
  { href: "/kitab", nama: "Kitab", ikon: "kitab" },
  { href: "/hadiah", nama: "Hadiah", ikon: "peti-harta" },
  { href: "/pengaturan", nama: "Atur", ikon: "roda-gigi" },
];

export function Kerangka({ children }: { children: React.ReactNode }) {
  const { gerak } = useTampilan();
  return <MotionConfig reducedMotion={gerak === "diam" ? "always" : "user"}><DaftarLuring /><Penyedia><Gerbang>{children}</Gerbang></Penyedia></MotionConfig>;
}

function Merek() {
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="merek"><img src="/ikon-192.png" alt="" width={34} height={34} />Ragadra</div>;
}

const SUDAH = "ragadra-mulai";

/** Urutan masuk: sambutan setiap kali dibuka, PIN kalau belum masuk, lalu aplikasi. */
function Gerbang({ children }: { children: React.ReactNode }) {
  const { koneksi } = useStore();
  const [layar, setLayar] = useState<"cek" | "sambutan" | "masuk" | "daftar" | "aplikasi">("cek");
  const { lewat, pintu } = usePintu();
  // Memuat ulang di tab yang sama tidak menampilkan sambutan lagi; membuka aplikasi dari awal menampilkannya.
  useEffect(() => { let s = false; try { s = sessionStorage.getItem(SUDAH) === "1"; } catch { /* diabaikan */ } setLayar(s ? "aplikasi" : "sambutan"); }, []);
  const buka = () => { try { sessionStorage.setItem(SUDAH, "1"); } catch { /* diabaikan */ } lewat(() => setLayar("aplikasi")); };
  const ke = (l: typeof layar) => { setLayar(l); scrollTo(0, 0); };
  const kunci = koneksi.mode === "kunci";
  return (
    <>
      {layar === "cek" ? <div className="memuat" role="status"><LoaderCircle className="putar" aria-hidden />Membuka peta</div>
        : layar === "sambutan" ? <Sambutan mulai={() => (kunci ? ke("masuk") : buka())} daftar={() => ke("daftar")} />
        : layar === "daftar" ? <Daftar kembali={() => ke("sambutan")} selesai={buka} />
        : layar === "masuk" || kunci ? <Masuk kembali={() => ke("sambutan")} daftar={() => ke("daftar")} selesai={buka} />
        : <Aplikasi>{children}</Aplikasi>}
      {pintu}
    </>
  );
}

function Aplikasi({ children }: { children: React.ReactNode }) {
  const { siap, settings, koneksi, pernahSync, sync, sinkron } = useStore();
  if (!siap) return <div className="memuat" role="status"><LoaderCircle className="putar" aria-hidden />Membuka peta</div>;
  if (!settings) {
    // Perangkat baru: tunggu data dari spreadsheet dulu sebelum menawarkan pengisian awal.
    if (koneksi.mode === "sheets" && !pernahSync) return (
      <div className="memuat" role="status">
        {sync.status === "gagal"
          ? <><CloudAlert aria-hidden /><p>{sync.error}</p><button className="btn" onClick={sinkron}>Coba lagi</button></>
          : <><LoaderCircle className="putar" aria-hidden />Menyiapkan buku petualanganmu</>}
      </div>
    );
    return <Awal />;
  }
  return <div className="shell"><SimpanGambar /><Nav /><main>{children}</main><Kabar /></div>;
}

/** Menyimpan gambar yang dipakai sehari-hari supaya tetap tampil tanpa internet. */
function SimpanGambar() {
  const { rpg, settings } = useApp(), hero = settings.pahlawan, monster = rpg.bos.monster.id;
  const rpgLencana = useRef(rpg.lencana.map((l) => l.ikon)).current;
  useEffect(() => {
    const hemat = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (process.env.NODE_ENV !== "production" || hemat || !navigator.onLine) return;
    const latihan = Object.keys(PERAGA), t = setTimeout(() => {
      navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ gambar: [
        ...MENU.map((m) => `/aset/ikon/${m.ikon}.svg`), ...["kotak", "segel", "sudut", "sudut-bawah", "pemisah", "cincin-perunggu", "cincin-perak", "cincin-emas"].map((b) => `/aset/bingkai/${b}.svg`),
        ...["avatar", "diam", "serang", "pose-diam", "pose-menang", "pose-istirahat"].map((a) => `/aset/pahlawan/${hero}/${a}.webp`),
        ...["avatar", "diam", "kena", "kalah", "pose-diam", "pose-kalah"].map((a) => `/aset/monster/${monster}/${a}.webp`),
        "/aset/adegan/peta-quest.webp", ...latihan.map((l) => `/aset/latihan/pose-${l}.webp`),
        ...Object.keys(ADEGAN).flatMap((a) => [0, 1, 2, 3, 4].map((i) => `/aset/adegan/${a}-${i}.webp`)),
        // Gambar kecil di Hadiah, Kitab, dan Atur.
        ...(["pahlawan", "monster"] as const).flatMap((j) => Object.keys(TANAH[j]).flatMap((x) => [`/aset/${j}/${x}/avatar.webp`, `/aset/${j}/${x}/pose-diam.webp`])),
        ...rpgLencana.flatMap((l) => [`/aset/lencana/${l}.webp`, `/aset/lencana/${l}-terkunci.webp`]), ...Object.keys(ADEGAN).map((a) => `/aset/adegan/${a}.webp`), ...Object.keys(BANGUNAN).map((b) => `/aset/bangunan/${b}.webp`),
        ...Object.keys(BENDA).map((b) => `/aset/benda/${b}.webp`), ...latihan.map((l) => `/aset/latihan/${l}.webp`),
      ] })).catch(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [hero, monster, rpgLencana]);
  return null;
}

function Nav() {
  const p = usePathname();
  const { koneksi, sync, sinkron, tunggu, pernahSync } = useStore();
  const lokal = koneksi.mode === "lokal";
  const [Awan, judul, rinci] = lokal
    ? [HardDrive, "Di perangkat ini", "Belum tersambung ke Sheets"] as const
    : sync.status === "gagal" ? [CloudAlert, "Belum terkirim", sync.error ?? ""] as const
    : sync.status === "jalan" ? [LoaderCircle, "Menyinkronkan", ""] as const
    : [CloudCheck, !pernahSync || Object.keys(tunggu).length ? "Menunggu dikirim" : "Tersinkron", sync.terakhir ? `Pukul ${new Date(sync.terakhir).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : ""] as const;
  const isi = <><Awan size={18} className={Awan === LoaderCircle ? "putar" : ""} aria-hidden /><span>{judul}<span className="rinci"><br />{rinci}</span></span></>;
  return (
    <nav className="nav" aria-label="Utama">
      <Merek />
      <KartuHero />
      <ul>
        {MENU.map(({ href, nama, ikon }) => (
          <li key={href}>
            <Link href={href} aria-current={p === href ? "page" : undefined}>
              {p === href && <motion.span layoutId="pil" className="pil" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Ikon n={ikon} size={26} polos /><span>{nama}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="kaki">
      {!lokal && <TombolKeluar className="sync keluar" />}
      {lokal ? <Link href="/pengaturan" className="sync" style={{ textDecoration: "none" }}>{isi}</Link>
        : <button className="sync" onClick={sinkron} aria-label={`${judul}. Sinkronkan sekarang`}>{isi}</button>}
      </div>
    </nav>
  );
}

export const TITIK: { id: Mulai; nama: string; ket: string }[] = [
  { id: "pelan", nama: "Mulai pelan", ket: "Lama tidak berolahraga, atau 20 push-up masih berat." },
  { id: "daftar", nama: "Sesuai daftar saya", ket: "20 push-up, 20 squat, 50 jumping jack, 2 × 12 crunch, plank 4 × 45 detik." },
  { id: "terbiasa", nama: "Sudah terbiasa", ket: "Rutin latihan dan daftar di atas terasa ringan." },
];

export function PilihHero({ nilai, ubah }: { nilai: Pahlawan; ubah: (p: Pahlawan) => void }) {
  return (
    <div className="pilih-hero" role="group" aria-label="Pahlawan">
      {(Object.keys(PAHLAWAN) as Pahlawan[]).map((p) => (
        <button type="button" key={p} aria-pressed={p === nilai} onClick={() => ubah(p)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/aset/pahlawan/${p}/pose-${p === nilai ? "menang" : "diam"}.webp`} alt="" draggable={false} /><b>{PAHLAWAN[p].tokoh}</b><small>{PAHLAWAN[p].nama}</small>
        </button>
      ))}
    </div>
  );
}

function Awal() {
  const { aksi, today, akun } = useStore();
  const [hero, setHero] = useState<Pahlawan>("ksatria");
  const [nama, setNama] = useState(akun.nama), [mulai, setMulai] = useState<Mulai>("daftar"), [palang, setPalang] = useState(false);
  return (
    <div className="gerbang">
      <div className="kiri malam">
        <Adegan id="barak" kosong bara />
        <h1>Tubuhmu adalah petualangannya</h1>
        <p>Setiap latihan adalah quest. Kumpulkan XP, kalahkan monster mingguan, dan tukar emas dengan hadiah pilihanmu. Berkemah untuk istirahat juga dihitung.</p>
        <PetaQuest langkah={7} selesai={4} pahlawan={hero} tujuan="naga" label="Ilustrasi peta perjalanan menuju naga" />
      </div>
      <div className="kanan">
        <form onSubmit={(e) => {
          e.preventDefault();
          aksi.mulai({ nama: nama.trim(), startDate: today, mulai, palang, jadwal: [...JADWAL_AWAL], kebiasaan: true, geser: {}, tukar: {}, susunan: {}, khusus: {}, pahlawan: hero, hadiah: HADIAH_AWAL, tebus: [], updatedAt: Date.now() });
        }}>
          <div className="field"><label htmlFor="nama">Nama panggilan</label><input id="nama" value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="given-name" maxLength={40} placeholder="Boleh dikosongkan" /></div>
          <fieldset><legend>Pilih pahlawanmu</legend><PilihHero nilai={hero} ubah={setHero} /></fieldset>
          <fieldset>
            <legend>Mulai dari mana?</legend>
            {TITIK.map((t) => (
              <label key={t.id} className="kartu-pilih"><input type="radio" name="mulai" checked={mulai === t.id} onChange={() => setMulai(t.id)} />{t.nama}<small>{t.ket}</small></label>
            ))}
          </fieldset>
          <Saklar on={palang} ubah={setPalang} judul="Punya palang pull-up" ket="Tanpa palang, latihan tarik memakai ransel dan meja." />
          <p className="muted" style={{ fontSize: ".95rem" }}>Punya penyakit jantung, nyeri dada, sering pusing, atau cedera? Bicara dengan dokter sebelum mulai.</p>
          <button className="btn utama">Mulai petualangan</button>
        </form>
      </div>
    </div>
  );
}
