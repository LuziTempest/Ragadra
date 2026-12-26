"use client";
import { ArrowDown, ArrowUp, Minus, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Dialog, Saklar } from "./kecil";
import { HARI, buatHari, buatItem, dow, hari, isiKelompok, itemLatihan, jenisHari, langkahItem, menitAerobik, namaLatihan, semuaId, teksTarget, tingkat } from "@/lib/engine";
import { JENIS, KEBIASAAN, LATIHAN, TETAP, URUTAN_JENIS, type Latihan, type Step } from "@/lib/program";
import { useApp } from "@/lib/store";
import type { Item, Jenis, Kelompok, Khusus, Settings } from "@/lib/types";

/** Satu baris yang sedang disunting. Angka null = target berupa teks bebas. */
interface Baris { item: Item; nama: string; teks: string; st: Step | null; naik: number; kardio: boolean; ubah: boolean }

const kode = () => Math.random().toString(36).slice(2, 8);
const naikBawaan = (id: string, satuan?: Step["satuan"]) => (TETAP[id] ? 0 : satuan === "detik" ? 5 : 1);

const keBaris = (s: Settings, item: Item): Baris => {
  const k = s.khusus[item.id], st = langkahItem(s, item);
  return { item, nama: item.label, teks: item.target, st, naik: k?.naik ?? naikBawaan(item.id, st?.satuan), kardio: k?.kardio ?? (!!LATIHAN[item.id]?.aerobik || item.id === "jalancepat"), ubah: false };
};
const teks = (b: Baris) => (b.st ? teksTarget(b.item.id, b.st) : b.teks);
const keItem = (b: Baris): Item => {
  if (!b.ubah) return b.item;
  const id = b.item.id, aerobik = b.kardio && b.st?.satuan === "menit" ? LATIHAN[id]?.aerobik || 1 : 0;
  return { ...b.item, label: b.nama.trim(), target: teks(b), mnt: b.st ? menitAerobik({ id, aerobik } as Latihan, b.st) : 0 };
};
const keKhusus = (b: Baris, sejak: string): Khusus => ({
  nama: b.nama.trim(), set: b.st?.set ?? 1, n: b.st?.n ?? 1, satuan: b.st?.satuan ?? "kali", sisi: !!b.st?.sisi, jeda: b.st?.jeda ?? 0,
  naik: b.st ? b.naik : 0, kardio: b.kardio, teks: b.st ? "" : b.teks.trim(), sejak,
});
/** Setelan baru setelah satu kelompok disunting untuk seterusnya. */
function terapkan(s: Settings, kelompok: Kelompok, baris: Baris[], sejak: string): Partial<Settings> {
  const khusus = { ...s.khusus }, geser = { ...s.geser };
  for (const b of baris) if (b.ubah) { khusus[b.item.id] = keKhusus(b, sejak); delete geser[b.item.id]; }
  return { susunan: { ...s.susunan, [kelompok]: baris.map((b) => b.item.id) }, khusus, geser };
}
const sah = (baris: Baris[]) => baris.length > 0 && baris.every((b) => b.nama.trim());

export function Angka({ label, nilai, ubah, min, maks, langkah = 1 }: { label: string; nilai: number; ubah: (n: number) => void; min: number; maks: number; langkah?: number }) {
  const id = useId();
  const [ketik, setKetik] = useState<string | null>(null);
  const jepit = (n: number) => Math.max(min, Math.min(maks, Math.round(n * 100) / 100));
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="angka-isi">
        <button type="button" onClick={() => ubah(jepit(nilai - langkah))} disabled={nilai <= min} aria-label={`Kurangi ${label.toLowerCase()}`}><Minus size={18} aria-hidden /></button>
        <input id={id} inputMode="decimal" value={ketik ?? String(nilai).replace(".", ",")} onFocus={(e) => e.target.select()}
          onChange={(e) => { const v = e.target.value.replace(/[^\d.,]/g, ""); setKetik(v); const n = parseFloat(v.replace(",", ".")); if (Number.isFinite(n) && n >= min && n <= maks) ubah(n); }}
          onBlur={() => { const n = parseFloat((ketik ?? "").replace(",", ".")); if (Number.isFinite(n)) ubah(jepit(n)); setKetik(null); }} />
        <button type="button" onClick={() => ubah(jepit(nilai + langkah))} disabled={nilai >= maks} aria-label={`Tambah ${label.toLowerCase()}`}><Plus size={18} aria-hidden /></button>
      </div>
    </div>
  );
}

/** Daftar baris yang bisa diubah, dihapus, diurutkan, dan ditambah. */
function DaftarSunting({ s, baris, set, kelompok, seterusnya, awalBuka }: { s: Settings; baris: Baris[]; set: (b: Baris[]) => void; kelompok: Kelompok; seterusnya: boolean; awalBuka?: string }) {
  const { today } = useApp();
  const [buka, setBuka] = useState<string | null>(awalBuka ?? null), [tambah, setTambah] = useState(false);
  const biasa = kelompok === "kebiasaan", ada = new Set(baris.map((b) => b.item.id));
  const ganti = (id: string, p: Partial<Baris>) => set(baris.map((b) => (b.item.id === id ? { ...b, ...p, ubah: true } : b)));
  const geser = (i: number, d: number) => { const n = [...baris]; [n[i], n[i + d]] = [n[i + d], n[i]]; set(n); };
  const pilihan = biasa
    ? [...KEBIASAAN, ...Object.keys(s.khusus).filter((i) => i.startsWith("h_"))]
    : ["pemanasan", ...semuaId(s).filter((i) => i !== "pemanasan"), "pendinginan", "peregangan"];
  const masuk = (b: Baris, langsungBuka: boolean) => {
    // Latihan masuk sebelum pendinginan, bukan sesudahnya.
    const akhir = !biasa && baris.at(-1)?.item.id === "pendinginan" ? baris.length - 1 : baris.length;
    set([...baris.slice(0, akhir), b, ...baris.slice(akhir)]);
    setTambah(false);
    setBuka(langsungBuka ? b.item.id : null);
  };
  const baru = () => {
    const id = `${biasa ? "h" : "c"}_${kode()}`, st: Step | null = biasa ? null : { nama: "", set: 3, n: 10, satuan: "kali", jeda: 60 };
    masuk({ item: { id, label: "", target: "", done: false, lv: null, mnt: 0 }, nama: "", teks: biasa ? "Sepanjang hari" : "", st, naik: 1, kardio: false, ubah: true }, true);
  };

  return (
    <div>
      <ul className="daftar sunting">
        {baris.map((b, i) => {
          const id = b.item.id, st = b.st, jog = id === "jog", terbuka = buka === id;
          return (
            <li key={id}>
              <span className="isi"><b>{b.nama || "Belum diberi nama"}</b><small>{teks(b)}</small></span>
              <span className="baris" style={{ gap: 0, flexWrap: "nowrap" }}>
                <button type="button" className="ikon" aria-expanded={terbuka} onClick={() => setBuka(terbuka ? null : id)} aria-label={`Ubah ${b.nama || "latihan baru"}`}><Pencil size={19} aria-hidden /></button>
                <button type="button" className="ikon" onClick={() => set(baris.filter((x) => x !== b))} aria-label={`Hapus ${b.nama || "latihan baru"} dari daftar`}><Trash2 size={19} aria-hidden /></button>
              </span>
              {terbuka && (
                <div className="panel">
                  <label className="field"><span>Nama</span><input value={b.nama} maxLength={80} autoFocus={!b.nama} onChange={(e) => ganti(id, { nama: e.target.value })} aria-invalid={!b.nama.trim()} placeholder={biasa ? "Misalnya: tidak begadang" : "Misalnya: sit-up"} /></label>
                  {!st && <label className="field"><span>Target</span><input value={b.teks} maxLength={80} onChange={(e) => ganti(id, { teks: e.target.value })} /></label>}
                  {st && (
                    <>
                      <div className="kisi">
                        <Angka label={jog ? "Berapa kali lari" : id === "shadow" ? "Ronde" : "Set"} nilai={st.set} min={1} maks={20} ubah={(n) => ganti(id, { st: { ...st, set: Math.round(n) } })} />
                        <Angka label={jog ? "Lari (menit)" : st.satuan === "kali" ? "Jumlah" : st.satuan === "detik" ? "Detik" : "Menit"} nilai={st.n} min={st.satuan === "menit" ? 0.5 : 1} maks={1000} langkah={st.satuan === "detik" ? 5 : 1} ubah={(n) => ganti(id, { st: { ...st, n: st.satuan === "menit" ? n : Math.round(n) } })} />
                        {jog ? <Angka label="Jalan (menit)" nilai={st.jeda / 60} min={0} maks={15} langkah={0.5} ubah={(n) => ganti(id, { st: { ...st, jeda: Math.round(n * 60) } })} />
                          : <Angka label="Jeda (detik)" nilai={st.jeda} min={0} maks={900} langkah={15} ubah={(n) => ganti(id, { st: { ...st, jeda: Math.round(n) } })} />}
                        {!jog && id !== "shadow" && (
                          <label className="field"><span>Satuan</span>
                            <select value={st.satuan} onChange={(e) => { const satuan = e.target.value as Step["satuan"]; ganti(id, { st: { ...st, satuan, n: satuan === "detik" ? 30 : satuan === "menit" ? 5 : 10 }, naik: naikBawaan(id, satuan) }); }}>
                              <option value="kali">Kali</option><option value="detik">Detik</option><option value="menit">Menit</option>
                            </select>
                          </label>
                        )}
                        {seterusnya && <Angka label="Naik tiap berhasil" nilai={b.naik} min={0} maks={60} langkah={st.satuan === "detik" ? 5 : 1} ubah={(naik) => ganti(id, { naik })} />}
                      </div>
                      {seterusnya && <p className="muted" style={{ fontSize: ".95rem" }}>{b.naik ? `Setiap sesi yang terasa pas atau ringan menambah ${String(b.naik).replace(".", ",")} ${st.satuan}.` : "Targetnya tetap, tidak naik sendiri."}{!b.ubah && LATIHAN[id] ? " Sebelum diubah, latihan ini memakai tangga bawaan." : ""}</p>}
                      {!jog && id !== "shadow" && <Saklar on={!!st.sisi} ubah={(sisi) => ganti(id, { st: { ...st, sisi } })} judul="Per sisi" ket="Kiri dan kanan dihitung terpisah." />}
                      {st.satuan === "menit" && !LATIHAN[id]?.aerobik && <Saklar on={b.kardio} ubah={(kardio) => ganti(id, { kardio })} judul="Hitung sebagai kardio" ket="Masuk ke menit aerobik mingguan." />}
                    </>
                  )}
                  <div className="baris">
                    <button type="button" className="btn" disabled={i === 0} onClick={() => geser(i, -1)}><ArrowUp size={18} aria-hidden />Naikkan</button>
                    <button type="button" className="btn" disabled={i === baris.length - 1} onClick={() => geser(i, 1)}><ArrowDown size={18} aria-hidden />Turunkan</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!tambah ? <button type="button" className="btn" style={{ marginTop: 14, width: "100%" }} onClick={() => setTambah(true)}><Plus size={18} aria-hidden />Tambah {biasa ? "kebiasaan" : "latihan"}</button> : (
        <div className="panel" style={{ marginTop: 14 }}>
          <div className="chips">
            <button type="button" onClick={baru} style={{ borderColor: "var(--emas)" }}><Plus size={16} aria-hidden style={{ verticalAlign: -3, marginRight: 4 }} />Buat sendiri</button>
            {pilihan.filter((i) => !ada.has(i)).map((i) => (
              <button key={i} type="button" onClick={() => masuk(keBaris(s, buatItem(s, tingkat(s, {}, today), i, s.startDate)), false)}>{namaLatihan(s, i)}</button>
            ))}
          </div>
          <button type="button" className="btn" onClick={() => setTambah(false)}>Batal menambah</button>
        </div>
      )}
    </div>
  );
}

/** Dialog untuk mengubah daftar satu hari, dengan pilihan berlaku seterusnya. */
export function UbahHari({ date, tutup, awalBuka }: { date: string; tutup: () => void; awalBuka?: string }) {
  const { settings: s, logs, aksi, today } = useApp();
  const asal = hari(s, logs, date);
  const [jenis, setJenis] = useState<Jenis>(asal.type);
  const [baris, setBaris] = useState(() => itemLatihan(asal).map((i) => keBaris(s, i)));
  const [seterusnya, setS] = useState(false);
  const rest = jenis === "istirahat";
  const gantiJenis = (j: Jenis) => {
    const lama = new Map(asal.items.map((i) => [i.id, i]));
    setJenis(j);
    setBaris(itemLatihan(j === asal.type ? asal : buatHari(s, logs, date, j)).map((i) => keBaris(s, { ...i, done: !!lama.get(i.id)?.done })));
  };
  const simpan = () => {
    const berubah = baris.some((b) => b.ubah) || baris.map((b) => b.item.id).join() !== itemLatihan(jenis === asal.type ? asal : buatHari(s, logs, date, jenis)).map((i) => i.id).join();
    if (seterusnya && berubah) {
      const p = terapkan(s, jenis, baris, date), baruS = { ...s, ...p };
      aksi.atur(p);
      if (logs[date] || jenis !== jenisHari(s, logs, date)) {
        const lv = tingkat(baruS, logs, date);
        aksi.susunHari(date, jenis, baris.map((b) => (b.ubah ? { ...buatItem(baruS, lv, b.item.id, date), done: b.item.done } : b.item)));
      }
    } else if (!berubah && date > today && !logs[date]) aksi.atur({ tukar: { ...s.tukar, [date]: jenis } });
    else if (berubah || jenis !== asal.type) aksi.susunHari(date, jenis, baris.map(keItem));
    tutup();
  };
  return (
    <Dialog judul={`Ubah ${date === today ? "hari ini" : HARI[dow(date)]}`} tutup={tutup}>
      <div className="field"><span>Jenis latihan</span>
        <div className="chips" role="group" aria-label="Jenis latihan">
          {URUTAN_JENIS.filter((j) => j !== "istirahat").map((j) => <button type="button" key={j} aria-pressed={j === jenis} onClick={() => gantiJenis(j)}>{JENIS[j].ringkas}</button>)}
        </div>
      </div>
      {rest ? <p className="muted">Hari ini istirahat. Pilih jenis di atas kalau mau latihan.</p> : (
        <>
          <DaftarSunting key={jenis} s={s} baris={baris} set={setBaris} kelompok={jenis} seterusnya={seterusnya} awalBuka={awalBuka} />
          <div className="field"><span>Berlaku untuk</span>
            <div className="pilih2" role="group" aria-label="Berlaku untuk">
              <button type="button" aria-pressed={!seterusnya} onClick={() => setS(false)}>Hanya hari ini</button>
              <button type="button" aria-pressed={seterusnya} onClick={() => setS(true)}>Setiap {JENIS[jenis].ringkas.toLowerCase()}</button>
            </div>
          </div>
        </>
      )}
      {!rest && !sah(baris) && <p className="salah" role="alert">{baris.length ? "Isi nama latihan yang masih kosong." : "Sisakan sedikitnya satu latihan. Kalau tidak mau latihan, pakai Istirahat seharian."}</p>}
      <button className="btn utama" disabled={rest || !sah(baris)} onClick={simpan}>Simpan perubahan</button>
    </Dialog>
  );
}

/** Bagian Pengaturan: isi bawaan tiap jenis latihan dan kebiasaan. */
export function IsiProgram() {
  const { settings: s } = useApp();
  const [kelompok, setK] = useState<Kelompok>("rumahan");
  return (
    <>
      <div className="chips" role="group" aria-label="Pilih daftar">
        {([...URUTAN_JENIS.filter((j) => j !== "istirahat"), "kebiasaan"] as Kelompok[]).map((k) => <button key={k} aria-pressed={k === kelompok} onClick={() => setK(k)}>{k === "kebiasaan" ? "Kebiasaan" : JENIS[k].ringkas}</button>)}
      </div>
      <Isi key={kelompok + JSON.stringify([s.susunan[kelompok], s.khusus, s.mulai])} kelompok={kelompok} />
    </>
  );
}
function Isi({ kelompok }: { kelompok: Kelompok }) {
  const { settings: s, logs, aksi, today } = useApp();
  const awal = useMemo(() => {
    const lv = tingkat(s, logs, today);
    return isiKelompok(s, kelompok).map((id) => keBaris(s, buatItem(s, lv, id, s.startDate)));
  }, [s, logs, today, kelompok]);
  const [draf, setDraf] = useState<Baris[] | null>(null);
  const baris = draf ?? awal;
  const khas = !!s.susunan[kelompok] || isiKelompok(s, kelompok).some((i) => s.khusus[i]);
  const reset = () => {
    const susunan = { ...s.susunan }, khusus = { ...s.khusus };
    delete susunan[kelompok];
    for (const i of kelompok === "kebiasaan" ? KEBIASAAN : JENIS[kelompok].isi) delete khusus[i];
    aksi.atur({ susunan, khusus });
    setDraf(null);
  };
  return (
    <>
      <DaftarSunting s={s} baris={baris} set={setDraf} kelompok={kelompok} seterusnya />
      {draf && !sah(baris) && <p className="salah" role="alert">{baris.length ? "Isi nama yang masih kosong." : "Sisakan sedikitnya satu baris."}</p>}
      <div className="baris">
        <button className="btn utama" disabled={!draf || !sah(baris)} onClick={() => { aksi.atur(terapkan(s, kelompok, baris, today)); setDraf(null); }}>Simpan perubahan</button>
        {draf && <button className="btn" onClick={() => setDraf(null)}>Batalkan</button>}
        {!draf && khas && <button className="btn" onClick={reset}><RotateCcw size={18} aria-hidden />Kembalikan ke bawaan</button>}
      </div>
    </>
  );
}
