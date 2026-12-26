"use client";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, Saklar } from "./kecil";
import { Angka } from "./penyunting";
import { MENIT_TAMBAHAN, addDays, bacaKm, bacaMenit, hari, itemAktivitas, jenisHari, menitAerobik, pace } from "@/lib/engine";
import { AKTIVITAS, LATIHAN } from "@/lib/program";
import { useApp } from "@/lib/store";
import type { Item } from "@/lib/types";

/** Mencatat atau mengubah aktivitas di luar to-do, untuk hari ini maupun hari yang sudah lewat. */
export function CatatAktivitas({ date, item, tutup }: { date: string; item?: Item; tutup: () => void }) {
  const { settings: s, logs, aksi, today } = useApp();
  const awal = AKTIVITAS.find((a) => a.id === item?.id.split("_")[1]) ?? AKTIVITAS[0];
  const [a, setA] = useState(awal), [tgl, setTgl] = useState(date);
  const [nama, setNama] = useState(item && awal.id === "lain" ? item.label : "");
  const [menit, setMenit] = useState(item ? bacaMenit(item) || 30 : 30), [km, setKm] = useState(item ? bacaKm(item) : 0);
  const [berat, setBerat] = useState(item?.mnt ? item.mnt > bacaMenit(item) * 1.5 : awal.berat);
  const [terjadwal, setTerjadwal] = useState(true), [ringankan, setRingankan] = useState(false);

  const sah = /^20\d\d-\d\d-\d\d$/.test(tgl) && tgl <= today && (a.id !== "lain" || !!nama.trim());
  const jog = a.id === "jogging", log = sah ? hari(s, logs, tgl) : null;
  const sesi = jog && !item ? log?.items.find((i) => i.id === "jog" && !i.done) : undefined;
  const besok = addDays(tgl, 1), tawarkan = jog && tgl === today && !logs[besok] && jenisHari(s, logs, besok) === "jogging";
  const kardio = a.kardio !== false;
  const hasil = itemAktivitas({ jenis: a.id, nama: a.id === "lain" ? nama.trim() : a.nama, menit, km: a.jarak ? km : 0, berat, kardio }, item && a === awal ? item.id.split("_")[2] : Math.random().toString(36).slice(2, 8));

  const simpan = () => {
    if (sesi && terjadwal) {
      const st = { nama: "", set: 1, n: menit, satuan: "menit" as const, jeda: 0 };
      aksi.gantiItem(tgl, { ...sesi, label: km ? `Jogging ${String(km).replace(".", ",")} km` : "Jogging", target: `${String(menit).replace(".", ",")} menit`, done: true, mnt: berat ? menitAerobik(LATIHAN.jog, st) : Math.round(menit) });
    } else aksi.aktivitas(tgl, hasil, item && { date, id: item.id });
    if (tawarkan && ringankan) aksi.atur({ tukar: { ...s.tukar, [besok]: "pemulihan" } });
    tutup();
  };
  return (
    <Dialog judul={item ? "Ubah aktivitas" : "Catat aktivitas lain"} tutup={tutup}>
      <div className="chips" role="group" aria-label="Aktivitas">
        {AKTIVITAS.map((x) => <button type="button" key={x.id} aria-pressed={x === a} onClick={() => { setA(x); setBerat(x.berat); }}>{x.nama}</button>)}
      </div>
      {a.id === "lain" && <label className="field"><span>Nama aktivitas</span><input value={nama} maxLength={60} onChange={(e) => setNama(e.target.value)} placeholder="Misalnya: naik gunung" /></label>}
      <div className="kisi">
        <Angka label="Lama (menit)" nilai={menit} min={1} maks={600} langkah={5} ubah={setMenit} />
        {a.jarak && <Angka label="Jarak (km), boleh 0" nilai={km} min={0} maks={300} langkah={0.5} ubah={setKm} />}
        <label className="field"><span>Tanggal</span><input type="date" value={tgl} max={today} onChange={(e) => setTgl(e.target.value)} /></label>
      </div>
      {a.jarak && km > 0 && <p className="muted num">Kecepatan rata-rata {pace(hasil)}.</p>}
      {kardio && (
        <div className="field"><span>Seberapa berat?</span>
          <div className="pilih2" role="group" aria-label="Seberapa berat">
            <button type="button" aria-pressed={!berat} onClick={() => setBerat(false)}>Sedang<small>Masih bisa mengobrol</small></button>
            <button type="button" aria-pressed={berat} onClick={() => setBerat(true)}>Berat<small>Susah mengobrol</small></button>
          </div>
        </div>
      )}
      {sesi && <Saklar on={terjadwal} ubah={setTerjadwal} judul="Ini sesi jogging terjadwal" ket={terjadwal ? "Mencentang jogging di daftar dengan hasil ini." : "Dicatat terpisah dari jogging di daftar."} />}
      {tawarkan && <Saklar on={ringankan} ubah={setRingankan} judul="Besok jadikan pemulihan aktif" ket="Besok terjadwal jogging. Jeda sehari membantu kaki pulih." />}
      <p className="muted">{sesi && terjadwal ? "" : menit >= MENIT_TAMBAHAN ? "Cukup untuk membuat hari ini tercapai. " : `Mulai ${MENIT_TAMBAHAN} menit, hari itu dihitung tercapai. `}{kardio ? `Menambah ${sesi && terjadwal ? (berat ? menit * 2 : menit) : hasil.mnt} menit aerobik.` : ""}</p>
      <button className="btn utama" disabled={!sah} onClick={simpan}>Simpan aktivitas</button>
      {item && <button className="btn" onClick={() => { aksi.hapusItem(date, item.id); tutup(); }}><Trash2 size={18} aria-hidden />Hapus aktivitas</button>}
    </Dialog>
  );
}
