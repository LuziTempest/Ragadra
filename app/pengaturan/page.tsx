"use client";
import { CircleCheck, Download, HardDrive, RotateCcw, TriangleAlert, Upload } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { PanelAkun, PanelAnggota } from "@/components/akun";
import { Bagian, Spanduk } from "@/components/bagian";
import { PilihHero, TITIK } from "@/components/kerangka";
import { Ikon } from "@/components/ikon";
import { Laga, type Pukulan } from "@/components/laga";
import { PAHLAWAN } from "@/lib/rpg";
import { PasangAplikasi } from "@/components/pasang";
import { Saklar } from "@/components/kecil";
import { IsiProgram } from "@/components/penyunting";
import { HARI, cekJadwal, iso } from "@/lib/engine";
import { JENIS, URUTAN_JENIS } from "@/lib/program";
import { useApp } from "@/lib/store";
import { BAWAAN, ELEMEN, PILIHAN, aturTampilan, useTampilan, type Kunci, type Tampilan } from "@/lib/tampilan";
import type { Jenis, Mulai } from "@/lib/types";

const unduh = (nama: string, isi: string, tipe: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi], { type: tipe }));
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
/** Titik koma dan BOM: langsung rapi di Excel berbahasa Indonesia. Awalan ' mencegah teks jadi rumus. */
const sel = (v: string | number) => { const t = String(v); return `"${(/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; };

const CONTOH: Record<string, { background: string; borderColor: string }> = {
  gelap: { background: "#1a0f0a", borderColor: "#ca8a04" }, kastil: { background: "#222429", borderColor: "#8d8a83" }, terang: { background: "#fbf6ea", borderColor: "#a8760f" },
  emas: { background: "#ca8a04", borderColor: "#f2c14e" }, zamrud: { background: "#1f9d63", borderColor: "#57d398" }, rubi: { background: "#db5a50", borderColor: "#f28b82" },
};
const HURUF: Record<string, string> = { fantasi: '"Cinzel Variable", serif', buku: '"Spectral", serif', polos: "system-ui, sans-serif" };
const UKURAN: Record<string, string> = { kecil: ".95rem", sedang: "1.1rem", besar: "1.3rem", jumbo: "1.5rem" };

function Pilihan({ kunci }: { kunci: Kunci[] }) {
  const t = useTampilan(), beda = kunci.some((k) => t[k] !== BAWAAN[k]);
  return (
    <div className="setel">
      {kunci.map((k) => (
        <fieldset key={k}>
          <legend>{PILIHAN[k].judul}</legend>
          <div className={k === "adegan" ? "segmen tempat" : "segmen"}>
            {Object.entries(PILIHAN[k].opsi).map(([v, nama]) => (
              <button key={v} type="button" aria-pressed={t[k] === v} onClick={() => aturTampilan({ [k]: v } as Partial<Tampilan>)} style={k === "huruf" ? { fontFamily: HURUF[v] } : undefined}>
                {CONTOH[v] && <span className="warna" style={CONTOH[v]} aria-hidden />}
                {k === "teks" && <span style={{ fontSize: UKURAN[v], fontWeight: 700 }} aria-hidden>A</span>}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {k === "adegan" && (v === "ikut" ? <span className="ikut" aria-hidden><Ikon n="kompas" size={34} /></span> : <img src={`/aset/adegan/${v}.webp`} alt="" loading="lazy" />)}
                {nama}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {beda && <button className="btn" onClick={() => aturTampilan(Object.fromEntries(kunci.map((k) => [k, BAWAAN[k]])) as Partial<Tampilan>)}><RotateCcw size={18} aria-hidden />Kembalikan pilihan awal</button>}
    </div>
  );
}
function SetelTampilan() {
  return (
    <Bagian judul="Tampilan" ikon="bola-kristal" nada="ungu" urut={1}>
      <p className="muted">Langsung berubah saat dipilih, dan disimpan untuk perangkat ini saja.</p>
      <Pilihan kunci={(Object.keys(PILIHAN) as Kunci[]).filter((k) => !ELEMEN.includes(k))} />
    </Bagian>
  );
}
/** Gambar mana saja yang ditampilkan, dengan contoh langsung. */
function SetelElemen() {
  const { settings: s, rpg } = useApp(), [pukul, setPukul] = useState<Pukulan | null>(null);
  const m = rpg.bos.monster;
  return (
    <Bagian judul="Gambar dan tokoh" ikon="helm" nada="merah" urut={2} ket="Contohnya berubah saat kamu memilih.">
      <Laga hero={s.pahlawan} namaHero={s.nama || PAHLAWAN[s.pahlawan].tokoh} monster={m.id} namaMonster={m.nama} hp={100} maks={100} adegan="barak" pukulan={pukul} />
      <div className="contoh"><span className="bingkai"><Ikon n="latihan-squat" size="100%" /></span><Ikon n="koin" size={44} /><Ikon n="peti-harta" size={44} /><Ikon n="api" size={44} /><button className="btn" onClick={() => setPukul({ id: Date.now(), hp: 80, teks: "-20" })}><Ikon n="pedang-silang" size={22} />Coba serang</button></div>
      <Pilihan kunci={ELEMEN} />
      <p className="muted">HP terasa berat? Pilih Diam pada pahlawan dan monster, atau Polos pada pemandangan.</p>
      <Link className="btn" href="/kitab"><Ikon n="kitab" size={24} />Lihat semua gambar di Kitab</Link>
    </Bagian>
  );
}

export default function Pengaturan() {
  const { settings: s, logs, aksi, koneksi, sync, sinkron, akun } = useApp();
  const pemilik = akun.id === "pemilik";
  const [pesan, setPesan] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const saran = cekJadwal(s.jadwal);

  const csv = () => {
    const b = Object.values(logs).sort((a, z) => (a.date < z.date ? -1 : 1)).flatMap((l) => l.items.map((i) => [l.date, JENIS[l.type].nama, i.label, i.target, i.done ? "Selesai" : "Belum", i.lv === null ? "" : i.lv + 1, i.mnt, l.rasa ?? "", l.catatan]));
    unduh(`ragadra-${iso(new Date())}.csv`, "\ufeff" + [["Tanggal", "Jenis", "Latihan", "Target", "Status", "Tingkat", "Menit aerobik", "Rasa", "Catatan"], ...b].map((r) => r.map(sel).join(";")).join("\r\n"), "text/csv");
  };

  return (
    <>
      <Spanduk adegan="pondok-penyihir"><h1>Pengaturan</h1><p>Atur tampilan, jadwal, dan isi latihan sesukamu.</p></Spanduk>
      <div className="form">
        <div>
        <SetelTampilan />
        <SetelElemen />
        <PanelAkun />
        {pemilik && <PasangAplikasi />}
        <Bagian judul="Google Sheets" ikon="gulungan" nada="hijau" urut={5}>
          {koneksi.mode === "sheets" ? (
            <>
              <p className="pesan">{sync.status === "gagal" ? <TriangleAlert size={20} aria-hidden /> : <CircleCheck size={20} aria-hidden />}{sync.status === "gagal" ? sync.error : pemilik ? "Tersambung. Centang di sini atau di spreadsheet, keduanya saling mengikuti." : "Tersambung. Progresmu tersimpan di spreadsheet pengelola dan muncul di semua perangkatmu."}</p>
              {sync.usang && pemilik && <p className="pesan"><TriangleAlert size={20} aria-hidden />Skrip di spreadsheet masih versi lama, jadi orang lain belum bisa membuat PIN. Tempel ulang Code.gs, lalu Deploy, Kelola deployment, Edit, Versi baru.</p>}
              <div className="baris"><button className="btn" onClick={sinkron} disabled={sync.status === "jalan"}>{sync.status === "jalan" ? "Menyinkronkan" : "Sinkronkan sekarang"}</button></div>
            </>
          ) : (
            <p className="pesan">{koneksi.masalah ? <TriangleAlert size={20} aria-hidden /> : <HardDrive size={20} aria-hidden />}{koneksi.masalah ?? "Belum tersambung. Data tersimpan di browser ini saja. Ikuti README untuk menyambungkan, dan riwayat yang ada akan ikut terkirim."}</p>
          )}
        </Bagian>
        </div>
        <div>
        <Bagian judul="Jadwal mingguan" ikon="kompas" nada="emas" urut={2}>
          <p className="muted">Berlaku untuk hari yang belum disentuh. Riwayatmu tidak berubah.</p>
          <div className="jadwal7">
            {HARI.map((h, i) => (
              <label key={h} className="field"><span>{h}</span>
                <select value={s.jadwal[i]} onChange={(e) => aksi.atur({ jadwal: s.jadwal.map((j, k) => (k === i ? (e.target.value as Jenis) : j)) })}>
                  {URUTAN_JENIS.map((j) => <option key={j} value={j}>{JENIS[j].nama}</option>)}
                </select>
              </label>
            ))}
          </div>
          <div role="status" style={{ display: "grid", gap: 8 }}>
            {saran.map((w) => <p key={w} className="pesan"><TriangleAlert size={20} aria-hidden />{w}</p>)}
            {!saran.length && <p className="pesan"><CircleCheck size={20} aria-hidden />Kekuatan, kardio, dan istirahat sudah berjarak dengan baik.</p>}
          </div>
        </Bagian>
        <Bagian judul="Isi latihan" ikon="pedang-silang" nada="emas" urut={3}>
          <p className="muted">Ubah target, urutan, atau tambahkan latihanmu sendiri. Untuk mengubah satu hari saja, pakai tombol Ubah di halaman Quest.</p>
          <IsiProgram />
        </Bagian>
        <Bagian judul="Pahlawan dan latihan" ikon="zirah" nada="merah" urut={3}>
          <PilihHero nilai={s.pahlawan} ubah={(pahlawan) => aksi.atur({ pahlawan })} />
          <label className="field"><span>Nama panggilan</span><input value={s.nama} maxLength={40} onChange={(e) => aksi.atur({ nama: e.target.value })} /></label>
          <label className="field"><span>Titik mulai</span>
            <select value={s.mulai} onChange={(e) => aksi.atur({ mulai: e.target.value as Mulai })}>{TITIK.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}</select>
            <span className="muted" style={{ fontSize: ".95rem" }}>{TITIK.find((t) => t.id === s.mulai)!.ket} Kenaikan yang sudah kamu kumpulkan tetap ditambahkan.</span>
          </label>
          <Saklar on={s.palang} ubah={(v) => aksi.atur({ palang: v })} judul="Punya palang pull-up" ket="Mengganti latihan tarik di hari kalistenik." />
          <Saklar on={s.kebiasaan} ubah={(v) => aksi.atur({ kebiasaan: v })} judul="Kebiasaan sehat" ket="Tidur, sayur dan buah, minum air di daftar harian." />
        </Bagian>
        <PanelAnggota />
        {!pemilik && <PasangAplikasi />}
        <Bagian judul="Cadangan" ikon="kunci" nada="hijau" urut={6}>
          <div className="baris">
            <button className="btn" onClick={csv}><Download size={18} aria-hidden />Unduh CSV untuk Excel</button>
            <button className="btn" onClick={() => unduh(`cadangan-ragadra-${iso(new Date())}.json`, JSON.stringify({ settings: s, logs }, null, 1), "application/json")}><Download size={18} aria-hidden />Unduh cadangan</button>
            <button className="btn" onClick={() => file.current?.click()}><Upload size={18} aria-hidden />Pulihkan cadangan</button>
            <input ref={file} type="file" accept="application/json" hidden aria-label="File cadangan" onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              let ok = false;
              try { ok = aksi.pulihkan(JSON.parse(await f.text())); } catch { /* bukan JSON */ }
              setPesan(ok ? "Cadangan dipulihkan." : "File ini bukan cadangan Ragadra. Pilih file yang diunduh dari tombol Unduh cadangan.");
            }} />
          </div>
          <p role="status">{pesan}</p>
        </Bagian>
        </div>
      </div>
    </>
  );
}
