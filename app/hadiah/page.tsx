"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Bagian, Pemisah, Spanduk } from "@/components/bagian";
import { Dialog } from "@/components/kecil";
import { Angka } from "@/components/penyunting";
import { Avatar, Bilah, FotoMonster, KartuBos, Koin } from "@/components/petualang";
import { Ikon } from "@/components/ikon";
import { tanggal } from "@/lib/engine";
import { EMAS, MONSTER, XP } from "@/lib/rpg";
import { useApp } from "@/lib/store";

type H = { id: string; nama: string; harga: number };

export default function Hadiah() {
  const { settings: s, rpg, aksi, today } = useApp();
  const [sunting, setSunting] = useState<H | null>(null), [tukar, setTukar] = useState<H | null>(null);
  const punya = rpg.lencana.filter((l) => l.kini >= l.target).length;
  return (
    <>
      <Spanduk adegan="arena">
        <h1>Balai Petualang</h1>
        <div className="profil">
        <Avatar id={s.pahlawan} level={rpg.level} size={120} />
        <div style={{ display: "grid", gap: 8 }}>
          <h2>Level {rpg.level}, {rpg.gelar}</h2>
          <Bilah nilai={rpg.sisa / rpg.perlu} label="XP menuju level berikutnya" />
          <p className="muted num">{rpg.perlu - rpg.sisa} XP lagi ke level {rpg.level + 1}.{rpg.berikut ? ` Gelar ${rpg.berikut.gelar} terbuka di level ${rpg.berikut.level}.` : ""}</p>
        </div>
        <Koin n={rpg.emas} />
        </div>
      </Spanduk>

      <div className="grafik">
      <div className="tumpuk">
        <Bagian judul="Toko hadiah" ikon="peti-terbuka" ket="Isi dan harganya kamu yang tentukan." aksi={<button className="btn" onClick={() => setSunting({ id: "", nama: "", harga: 150 })}><Plus size={17} aria-hidden />Tambah</button>}>
          {s.hadiah.length ? (
            <ul className="toko">
              {s.hadiah.map((h) => (
                <li key={h.id}>
                  <span className="bingkai"><Ikon n={h.harga <= rpg.emas ? "peti-terbuka" : "peti-harta"} size={26} /></span>
                  <span><b>{h.nama}</b><Koin n={h.harga} /><Bilah nilai={rpg.emas / h.harga} label={`Tabungan untuk ${h.nama}`} /></span>
                  <button className="ikon" onClick={() => setSunting(h)} aria-label={`Ubah ${h.nama}`}><Pencil size={19} aria-hidden /></button>
                  <button className="btn utama tukar" disabled={h.harga > rpg.emas} onClick={() => setTukar(h)}>{h.harga > rpg.emas ? `Kurang ${(h.harga - rpg.emas).toLocaleString("id-ID")}` : "Tukar"}</button>
                </li>
              ))}
            </ul>
          ) : <p className="kosong">Belum ada hadiah. Tambahkan sesuatu yang membuatmu semangat.</p>}
          {s.tebus.length > 0 && (
            <details className="tabel"><summary>Riwayat penukaran ({s.tebus.length})</summary>
              <div><table><thead><tr><th scope="col">Tanggal</th><th scope="col">Hadiah</th><th scope="col">Emas</th></tr></thead><tbody>{[...s.tebus].reverse().map((t, i) => <tr key={i}><td>{tanggal(t.date)}</td><td>{t.nama}</td><td>{t.harga}</td></tr>)}</tbody></table></div>
            </details>
          )}
        </Bagian>
      </div>
      <div className="tumpuk">
        <Bagian judul="Monster minggu ini" ikon="pedang-silang" nada="merah" className="duel"><KartuBos bos={rpg.bos} adegan="arena" /></Bagian>
      </div>

        <Pemisah />
        <Bagian lebar judul="Kitab monster" ikon="kitab" nada="merah" ket={`${new Set(rpg.menang.map((b) => b.monster.id)).size} dari ${MONSTER.length} jenis sudah dikalahkan.`}>
          <ul className="lencana">
            {MONSTER.map((m) => {
              const kali = rpg.menang.filter((b) => b.monster.id === m.id).length;
              return <li key={m.id} className={kali ? "" : "kunci"}><FotoMonster id={m.id} size={92} /><b>{m.nama}</b><small>{kali ? `Dikalahkan ${kali} kali` : "Belum dikalahkan"}</small></li>;
            })}
          </ul>
        </Bagian>
        <Bagian lebar judul="Lencana" ikon="piala" nada="ungu" ket={`${punya} dari ${rpg.lencana.length} terkumpul.`}>
          <ul className="lencana">
            {rpg.lencana.map((l) => {
              const dapat = l.kini >= l.target;
              return (
                <li key={l.id} className={dapat ? "" : "kunci"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="medali" src={`/aset/lencana/${l.ikon}${dapat ? "" : "-terkunci"}.webp`} alt="" loading="lazy" /><b>{l.nama}</b><small>{l.ket}</small>
                  {dapat ? <small>Didapat</small> : <><Bilah nilai={l.kini / l.target} label={l.nama} /><small className="num">{l.kini} dari {l.target}</small></>}
                </li>
              );
            })}
          </ul>
        </Bagian>
        <Bagian lebar judul="Cara mendapat hadiah" ikon="gulungan" nada="hijau">
          <table className="aturan">
            <thead><tr><th scope="col">Yang kamu lakukan</th><th scope="col">XP</th><th scope="col">Emas</th></tr></thead>
            <tbody>
              <tr><td>Satu baris latihan</td><td>{XP.latihan}</td><td></td></tr>
              <tr><td>Satu kebiasaan sehat</td><td>{XP.kebiasaan}</td><td></td></tr>
              <tr><td>Hari latihan tercapai</td><td>{XP.hari}</td><td>{EMAS.hari}</td></tr>
              <tr><td>Istirahat seharian, sampai 3 hari seminggu</td><td>{XP.istirahat}</td><td>{EMAS.istirahat}</td></tr>
              <tr><td>Aktivitas di luar jadwal, per menit, paling banyak {XP.maksTambahan} sehari</td><td>{XP.perMenit}</td><td></td></tr>
              <tr><td>Mengalahkan monster mingguan</td><td>{XP.bos}</td><td>{EMAS.bos}</td></tr>
              <tr><td>Naik level</td><td></td><td>{EMAS.level}</td></tr>
            </tbody>
          </table>
        </Bagian>

      </div>

      {sunting && <Sunting h={sunting} tutup={() => setSunting(null)} />}
      {tukar && (
        <Dialog judul="Tukar hadiah" tutup={() => setTukar(null)}>
          <div className="menang"><Ikon n="peti-terbuka" size={140} /><p>{tukar.nama} seharga {tukar.harga} emas. Sisa emasmu nanti {rpg.emas - tukar.harga}.</p></div>
          <button className="btn utama" onClick={() => { aksi.atur({ tebus: [...s.tebus, { nama: tukar.nama, harga: tukar.harga, date: today }] }); setTukar(null); }}>Tukar sekarang</button>
        </Dialog>
      )}
    </>
  );
}

function Sunting({ h, tutup }: { h: H; tutup: () => void }) {
  const { settings: s, aksi } = useApp();
  const [nama, setNama] = useState(h.nama), [harga, setHarga] = useState(h.harga);
  const simpan = () => {
    const n = { id: h.id || `r_${Math.random().toString(36).slice(2, 8)}`, nama: nama.trim(), harga: Math.round(harga) };
    aksi.atur({ hadiah: h.id ? s.hadiah.map((x) => (x.id === h.id ? n : x)) : [...s.hadiah, n] });
    tutup();
  };
  return (
    <Dialog judul={h.id ? "Ubah hadiah" : "Tambah hadiah"} tutup={tutup}>
      <label className="field"><span>Nama hadiah</span><input value={nama} maxLength={60} onChange={(e) => setNama(e.target.value)} placeholder="Misalnya: nongkrong di kafe" /></label>
      <Angka label="Harga (emas)" nilai={harga} min={1} maks={100000} langkah={25} ubah={setHarga} />
      <p className="muted">Satu minggu penuh memberi sekitar 275 emas.</p>
      <button className="btn utama" disabled={!nama.trim()} onClick={simpan}>Simpan hadiah</button>
      {h.id && <button className="btn" onClick={() => { aksi.atur({ hadiah: s.hadiah.filter((x) => x.id !== h.id) }); tutup(); }}><Trash2 size={18} aria-hidden />Hapus hadiah</button>}
    </Dialog>
  );
}
