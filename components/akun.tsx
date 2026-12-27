"use client";
import { ArrowLeft, Check, Copy, Eye, EyeOff, LogOut, Mail, ShieldCheck, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Bagian } from "./bagian";
import { Adegan } from "./gerak";
import { Ikon } from "./ikon";
import { Dialog, Saklar } from "./kecil";
import { useStore, type Akun } from "@/lib/store";

const kirim = async (url: string, isi: object) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) }).catch(() => null);
  if (!r) return { ok: false, error: "Tidak ada koneksi internet." };
  const j = await r.json().catch(() => ({}));
  return { ...j, ok: r.ok, error: r.ok ? undefined : j.error ?? "Terjadi kesalahan. Coba lagi." };
};

function Bingkai({ judul, ket, kembali, children }: { judul: string; ket: string; kembali: () => void; children: React.ReactNode }) {
  return (
    <div className="gerbang">
      <div className="kiri malam"><Adegan id="gerbang-naga" kosong bara /><span className="segel" /><h1>{judul}</h1><p>{ket}</p></div>
      <div className="kanan"><button className="btn kembali" onClick={kembali}><ArrowLeft size={18} aria-hidden />Kembali</button>{children}</div>
    </div>
  );
}

export function Masuk({ kembali, daftar, selesai }: { kembali: () => void; daftar: () => void; selesai: () => void }) {
  const { aksi } = useStore();
  const [pin, setPin] = useState(""), [lihat, setLihat] = useState(false), [salah, setSalah] = useState(""), [tunggu, setTunggu] = useState(false);
  return (
    <Bingkai judul="Gerbang kastil" ket="Tunjukkan PIN-mu untuk melanjutkan petualangan." kembali={kembali}>
      <form onSubmit={async (e) => { e.preventDefault(); setTunggu(true); setSalah(""); const r = await aksi.masuk(pin); setTunggu(false); if (r) setSalah(r); else selesai(); }}>
        <h2>Masuk</h2>
        <div className="field">
          <label htmlFor="pin">PIN</label>
          <div className="dengan-ikon">
            <input id="pin" type={lihat ? "text" : "password"} autoComplete="current-password" autoCapitalize="characters" spellCheck={false} value={pin} onChange={(e) => setPin(e.target.value)} required aria-invalid={!!salah} aria-describedby="ket-pin" />
            <button type="button" className="ikon" onClick={() => setLihat(!lihat)} aria-label={lihat ? "Sembunyikan PIN" : "Tampilkan PIN"}>{lihat ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}</button>
          </div>
          <span id="ket-pin" role="alert" className={salah ? "salah" : "muted"}>{salah || "Contoh: RGD-7K3F-QM2X-9TVA"}</span>
        </div>
        <button className="btn utama" disabled={tunggu}>{tunggu ? "Memeriksa" : "Masuk"}</button>
        <div className="pilih2"><button type="button" onClick={daftar}>Buat PIN baru<small>Belum pernah masuk</small></button><button type="button" onClick={daftar}>Lupa PIN<small>Ganti lewat email</small></button></div>
      </form>
    </Bingkai>
  );
}

export function Daftar({ kembali, selesai }: { kembali: () => void; selesai: () => void }) {
  const { aksi } = useStore();
  const [langkah, setLangkah] = useState<"email" | "kode" | "pin">("email");
  const [nama, setNama] = useState(""), [email, setEmail] = useState(""), [kode, setKode] = useState("");
  const [salah, setSalah] = useState(""), [tunggu, setTunggu] = useState(false), [jeda, setJeda] = useState(0), [disalin, setDisalin] = useState(false);
  const [hasil, setHasil] = useState<{ pin: string; lama: boolean; akun: Akun } | null>(null);
  useEffect(() => { if (!jeda) return; const t = setTimeout(() => setJeda(jeda - 1), 1000); return () => clearTimeout(t); }, [jeda]);

  const mintaKode = async () => {
    setTunggu(true); setSalah("");
    const r = await kirim("/api/daftar", { langkah: "kirim", email });
    setTunggu(false);
    if (!r.ok) { setSalah(r.error); return; }
    setKode(""); setJeda(60); setLangkah("kode");
  };
  const cekKode = async () => {
    setTunggu(true); setSalah("");
    const r = await kirim("/api/daftar", { langkah: "cek", email, nama, kode });
    setTunggu(false);
    if (!r.ok) { setSalah(r.error); if (r.ulang) setJeda(0); return; }
    setHasil({ pin: r.pin, lama: r.lama, akun: r.akun }); setLangkah("pin");
  };

  return (
    <Bingkai judul={langkah === "pin" ? "PIN-mu sudah jadi" : "Bergabung ke Ragadra"} ket={langkah === "pin" ? "Simpan baik-baik. PIN ini kunci ke petualanganmu." : "Setiap petualang punya PIN dan progresnya sendiri."}
      kembali={langkah === "kode" ? () => { setLangkah("email"); setSalah(""); } : langkah === "pin" ? () => { if (hasil) { aksi.lanjutkan(hasil.akun); selesai(); } } : kembali}>
      {langkah === "email" && (
        <form onSubmit={(e) => { e.preventDefault(); void mintaKode(); }}>
          <h2>Verifikasi email</h2>
          <div className="field"><label htmlFor="nama-baru">Nama panggilan</label><input id="nama-baru" value={nama} maxLength={40} autoComplete="given-name" onChange={(e) => setNama(e.target.value)} /></div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={email} maxLength={100} autoComplete="email" required onChange={(e) => setEmail(e.target.value)} aria-describedby="ket-email" aria-invalid={!!salah} />
            <span id="ket-email" role="alert" className={salah ? "salah" : "muted"}>{salah || "Kode 6 angka dikirim ke sini. Lupa PIN? Pakai email yang sama seperti dulu."}</span></div>
          <p className="pesan muted"><ShieldCheck size={20} aria-hidden />Email dan data latihanmu disimpan di spreadsheet milik pengelola Ragadra, jadi pengelola bisa melihatnya.</p>
          <button className="btn utama" disabled={tunggu}><Mail size={18} aria-hidden />{tunggu ? "Mengirim" : "Kirim kode"}</button>
        </form>
      )}
      {langkah === "kode" && (
        <form onSubmit={(e) => { e.preventDefault(); void cekKode(); }}>
          <h2>Masukkan kode</h2>
          <p>Kami mengirim kode ke <b>{email}</b>. Berlaku 10 menit. Kalau tidak ada, cek folder spam.</p>
          <div className="field"><label htmlFor="kode">Kode 6 angka</label><input id="kode" className="kode" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required value={kode} onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))} aria-invalid={!!salah} aria-describedby="ket-kode" />
            <span id="ket-kode" role="alert" className="salah">{salah}</span></div>
          <button className="btn utama" disabled={tunggu || kode.length !== 6}>{tunggu ? "Memeriksa" : "Buat PIN"}</button>
          <button type="button" className="btn" disabled={tunggu || jeda > 0} onClick={mintaKode}>{jeda ? `Kirim ulang dalam ${jeda} detik` : "Kirim ulang kode"}</button>
        </form>
      )}
      {langkah === "pin" && hasil && (
        <form onSubmit={(e) => { e.preventDefault(); aksi.lanjutkan(hasil.akun); selesai(); }}>
          <h2>{hasil.lama ? "PIN baru" : "PIN-mu"}</h2>
          <output className="pin-jadi">{hasil.pin}</output>
          <p>Catat sekarang, karena PIN ini tidak ditampilkan lagi.{hasil.lama ? " PIN lamamu sudah tidak berlaku, dan progresmu tetap ada." : " Kalau hilang, buat yang baru lewat email yang sama."}</p>
          <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(hasil.pin).then(() => setDisalin(true)).catch(() => {})}>{disalin ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}{disalin ? "PIN disalin" : "Salin PIN"}</button>
          <button className="btn utama">Mulai petualangan</button>
        </form>
      )}
    </Bingkai>
  );
}

export function TombolKeluar({ className = "btn" }: { className?: string }) {
  const { aksi, tunggu, sync, sinkron } = useStore();
  const [buka, setBuka] = useState(false), [salah, setSalah] = useState("");
  const belum = Object.keys(tunggu).length;
  return (
    <>
      <button className={className} onClick={() => { setSalah(""); setBuka(true); }}><LogOut size={18} aria-hidden />Keluar</button>
      {buka && (
        <Dialog judul="Keluar dari Ragadra?" tutup={() => setBuka(false)}>
          {belum ? (
            <>
              <p className="pesan"><TriangleAlert size={20} aria-hidden />Ada {belum} hari yang belum terkirim ke spreadsheet. Kirim dulu supaya tidak hilang.</p>
              <button className="btn utama" onClick={sinkron} disabled={sync.status === "jalan"}>{sync.status === "jalan" ? "Mengirim" : "Kirim sekarang"}</button>
              {sync.status === "gagal" && <p className="salah" role="alert">{sync.error}</p>}
            </>
          ) : (
            <>
              <p>Progresmu aman di spreadsheet. Siapkan PIN-mu untuk masuk lagi.</p>
              <button className="btn utama" onClick={async () => { const r = await aksi.keluar(); if (r) setSalah(r); }}><LogOut size={18} aria-hidden />Keluar</button>
              {salah && <p className="salah" role="alert">{salah}</p>}
            </>
          )}
          <button className="btn" onClick={() => setBuka(false)}>Tetap di sini</button>
        </Dialog>
      )}
    </>
  );
}

export function PanelAkun() {
  const { akun, koneksi, settings } = useStore();
  if (koneksi.mode !== "sheets") return null;
  const pemilik = akun.id === "pemilik";
  return (
    <Bagian judul="Akun" ikon="kunci" nada="merah" urut={5}>
      <p><b>{settings?.nama || akun.nama || "Petualang"}</b>{pemilik ? ", pengelola" : `, ${akun.email}`}</p>
      <p className="muted">{pemilik ? "PIN pengelola diganti lewat APP_PIN di Vercel, lalu deploy ulang." : "Mau ganti PIN? Keluar, pilih Lupa PIN, lalu verifikasi emailmu."}</p>
      <div className="baris"><TombolKeluar /></div>
    </Bagian>
  );
}

interface Anggota { id: string; nama: string; email: string; dibuat: string; terakhir: string; aktif: boolean }
/** Hanya untuk pengelola. */
export function PanelAnggota() {
  const { akun, koneksi } = useStore();
  const boleh = koneksi.mode === "sheets" && akun.id === "pemilik";
  const [d, setD] = useState<{ dibuka: boolean; maks: number; anggota: Anggota[] } | null>(null), [salah, setSalah] = useState(""), [sibuk, setSibuk] = useState(true);
  const minta = useCallback(async (isi: object) => {
    setSibuk(true);
    const r = await kirim("/api/anggota", isi);
    setSibuk(false);
    if (r.ok) { setD({ dibuka: r.dibuka, maks: r.maks, anggota: r.anggota }); setSalah(""); } else setSalah(r.error);
  }, []);
  useEffect(() => { if (boleh) void minta({}); }, [boleh, minta]);
  if (!boleh) return null;
  return (
    <Bagian judul="Petualang lain" ikon="mahkota" nada="ungu" urut={5} ket={d ? `${d.anggota.length} dari ${d.maks} tempat terisi.` : undefined}>
      {salah && <p className="pesan"><TriangleAlert size={20} aria-hidden />{salah}</p>}
      {!d && !salah && <p className="muted">Memuat daftar.</p>}
      {d && (
        <>
          <Saklar on={d.dibuka} ubah={(v) => !sibuk && void minta({ pendaftaran: v ? "buka" : "tutup" })} judul="Pendaftaran dibuka" ket="Orang yang membuka alamat ini bisa membuat PIN sendiri. Matikan kalau sudah cukup." />
          {d.anggota.length ? (
            <ul className="daftar anggota">{d.anggota.map((a) => (
              <li key={a.id}><span className="isi"><b>{a.nama || "Tanpa nama"}</b><small>{a.email}</small><small>Terakhir masuk {a.terakhir || a.dibuat}</small></span>
                <button className="btn" disabled={sibuk} onClick={() => void minta({ id: a.id, aktif: !a.aktif })}>{a.aktif ? "Blokir" : "Aktifkan"}</button></li>
            ))}</ul>
          ) : <p className="kosong">Belum ada yang bergabung. Bagikan alamat webmu, lalu mereka membuat PIN sendiri.</p>}
        </>
      )}
    </Bagian>
  );
}
