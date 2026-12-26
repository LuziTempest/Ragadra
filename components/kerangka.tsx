"use client";
import { CloudAlert, CloudCheck, HardDrive, LoaderCircle } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Daftar, Masuk, TombolKeluar } from "./akun";
import { Rpg, type NamaIkon } from "./ikon";
import { Saklar } from "./kecil";
import { PetaQuest } from "./lintasan";
import { DaftarLuring } from "./pasang";
import { Kabar, KartuHero } from "./petualang";
import { Sambutan, usePintu } from "./sambutan";
import { JADWAL_AWAL } from "@/lib/program";
import { HADIAH_AWAL, PAHLAWAN, type Pahlawan } from "@/lib/rpg";
import { Penyedia, useStore } from "@/lib/store";
import { useTampilan } from "@/lib/tampilan";
import type { Mulai } from "@/lib/types";

const MENU: { href: string; nama: string; ikon: NamaIkon }[] = [
  { href: "/", nama: "Quest", ikon: "pedang" },
  { href: "/jadwal", nama: "Jurnal", ikon: "gulungan" },
  { href: "/progres", nama: "Dasbor", ikon: "peta" },
  { href: "/hadiah", nama: "Hadiah", ikon: "peti" },
  { href: "/pengaturan", nama: "Atur", ikon: "roda" },
];

export function Kerangka({ children }: { children: React.ReactNode }) {
  const { gerak } = useTampilan();
  return <MotionConfig reducedMotion={gerak === "diam" ? "always" : "user"}><DaftarLuring /><Penyedia><Gerbang>{children}</Gerbang></Penyedia></MotionConfig>;
}

function Merek() {
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="merek"><img src="/icon.svg" alt="" width={34} height={34} />Ragadra</div>;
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
  return <div className="shell"><Nav /><main>{children}</main><Kabar /></div>;
}

function Nav() {
  const p = usePathname();
  const { koneksi, sync, sinkron, tunggu, pernahSync } = useStore();
  const lokal = koneksi.mode === "lokal";
  const [Ikon, judul, rinci] = lokal
    ? [HardDrive, "Di perangkat ini", "Belum tersambung ke Sheets"] as const
    : sync.status === "gagal" ? [CloudAlert, "Belum terkirim", sync.error ?? ""] as const
    : sync.status === "jalan" ? [LoaderCircle, "Menyinkronkan", ""] as const
    : [CloudCheck, !pernahSync || Object.keys(tunggu).length ? "Menunggu dikirim" : "Tersinkron", sync.terakhir ? `Pukul ${new Date(sync.terakhir).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : ""] as const;
  const isi = <><Ikon size={18} className={Ikon === LoaderCircle ? "putar" : ""} aria-hidden /><span>{judul}<span className="rinci"><br />{rinci}</span></span></>;
  return (
    <nav className="nav" aria-label="Utama">
      <Merek />
      <KartuHero />
      <ul>
        {MENU.map(({ href, nama, ikon }) => (
          <li key={href}>
            <Link href={href} aria-current={p === href ? "page" : undefined}>
              {p === href && <motion.span layoutId="pil" className="pil" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <Rpg n={ikon} size={24} /><span>{nama}</span>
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
      {(Object.keys(PAHLAWAN) as Pahlawan[]).map((p) => <button type="button" key={p} aria-pressed={p === nilai} onClick={() => ubah(p)}><Rpg n={p} size={48} /><b>{PAHLAWAN[p].nama}</b><small>{PAHLAWAN[p].ket}</small></button>)}
    </div>
  );
}

function Awal() {
  const { aksi, today, akun } = useStore();
  const [hero, setHero] = useState<Pahlawan>("ksatria");
  const [nama, setNama] = useState(akun.nama), [mulai, setMulai] = useState<Mulai>("daftar"), [palang, setPalang] = useState(false);
  return (
    <div className="gerbang">
      <div className="kiri">
        <h1>Tubuhmu adalah petualangannya</h1>
        <p>Setiap latihan adalah quest. Kumpulkan XP, kalahkan monster mingguan, dan tukar emas dengan hadiah pilihanmu. Berkemah untuk istirahat juga dihitung.</p>
        <PetaQuest langkah={7} selesai={4} pahlawan={hero} tujuan="naga" warna="#e0523f" label="Ilustrasi peta perjalanan menuju naga" />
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
