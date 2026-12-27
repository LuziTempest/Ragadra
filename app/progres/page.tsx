"use client";
import Link from "next/link";
import { Ikon, type NamaIkon } from "@/components/ikon";
import { ikonItem } from "@/lib/rpg";
import { Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { CatatAktivitas } from "@/components/aktivitas";
import { Bagian, Spanduk } from "@/components/bagian";
import { BatangHari, Donat, GarisXP, HariPerMinggu, MenitAerobik, PetaHari, Radar, Tabel, Tangga } from "@/components/grafik";
import { TARGET_WHO, bacaKm, bacaMenit, daftarMinggu, itemTambahan, latihan, pace, riwayatSemua, semuaId, status, tanggal } from "@/lib/engine";
import { atribut, pembagian, perHari, xpMingguan } from "@/lib/dasbor";
import { useApp } from "@/lib/store";
import type { Item } from "@/lib/types";

export default function Progres() {
  const { settings: s, logs, today, rpg } = useApp();
  const [id, setId] = useState<string | null>(null);
  const mg = useMemo(() => daftarMinggu(s, logs, today, 12), [s, logs, today]);
  const r = rpg.rentet;
  const st = useMemo(() => Object.keys(logs).map((d) => status(s, logs, d, today)), [s, logs, today]);
  // Latihan yang diganti targetnya digambar mulai dari penggantian itu.
  const { ada, jejak } = useMemo(() => {
    const semua = riwayatSemua(logs), jejak = (i: string) => (semua[i] ?? []).filter((t) => t.date >= (s.khusus[i]?.sejak ?? ""));
    return { jejak, ada: semuaId(s).map((i) => latihan(s, i)!).filter((l) => l.tangga.length > 1 && jejak(l.id).length) };
  }, [s, logs]);
  const pilih = ada.some((l) => l.id === id) ? (id as string) : ada[0]?.id;
  const titik = pilih ? jejak(pilih) : [];
  const [catat, setCatat] = useState<{ date: string; item?: Item } | null>(null), [semua, setSemua] = useState(false);
  const ekstra = Object.keys(logs).sort().reverse().flatMap((d) => itemTambahan(logs[d]).map((item) => ({ date: d, item })));
  const jarak = Object.values(logs).flatMap((l) => l.items).filter((i) => i.done).reduce((a, i) => a + bacaKm(i), 0);
  const jam = ekstra.filter((x) => x.item.done).reduce((a, x) => a + bacaMenit(x.item), 0);
  const kini = mg[mg.length - 1], kurang = TARGET_WHO - kini.menit;

  const xp = useMemo(() => xpMingguan(s, logs, today, mg), [s, logs, today, mg]);
  const { bagi, atr, hr } = useMemo(() => ({ bagi: pembagian(s, logs, today), atr: atribut(s, logs, today), hr: perHari(s, logs, today) }), [s, logs, today]);
  const kosong = !Object.values(logs).some((l) => l.items.some((i) => i.done));
  const kpi: { ikon: NamaIkon; nama: string; nilai: string; ket: string }[] = [
    { ikon: "mahkota", nama: "Level", nilai: String(rpg.level), ket: rpg.gelar },
    { ikon: "bintang", nama: "Total XP", nilai: rpg.xp.toLocaleString("id-ID"), ket: `${rpg.perlu - rpg.sisa} lagi naik level` },
    { ikon: "koin", nama: "Emas", nilai: rpg.emas.toLocaleString("id-ID"), ket: `${rpg.emasTotal.toLocaleString("id-ID")} sepanjang waktu` },
    { ikon: "api", nama: "Beruntun", nilai: String(r.kini), ket: `Terpanjang ${r.terbaik} hari` },
    { ikon: "pedang-silang", nama: "Hari latihan", nilai: String(st.filter((x) => x === "capai").length), ket: `${kini.capai} minggu ini` },
    { ikon: "api-unggun", nama: "Hari istirahat", nilai: String(st.filter((x) => x === "istirahat").length), ket: `${kini.istirahat} minggu ini` },
  ];

  return (
    <>
      <Spanduk adegan="gerbang-naga"><h1>Dasbor Petualangan</h1><p>Latihan dan istirahat sama-sama dihitung. Bolong satu hari tidak memutus rentetan, dua hari berturut-turut memutus.</p></Spanduk>
      {kosong && <p className="kabar-kosong"><Ikon n="gulungan" size={26} />Diagram masih kosong dan mulai terisi sejak centang pertamamu. <Link href="/">Buka quest hari ini</Link></p>}
      <dl className="kpi">{kpi.map((k) => <div key={k.nama}><span className="bingkai"><Ikon n={k.ikon} size={28} /></span><dt>{k.nama}</dt><dd className="num">{k.nilai}</dd><dd className="ket">{k.ket}</dd></div>)}</dl>

      <div className="grafik">
        <div className="lebar tiga-panel">
          <Bagian judul="Perolehan XP" ikon="bintang" ket="12 minggu terakhir"><GarisXP data={xp} /><Tabel kepala={["Minggu mulai", "XP"]} baris={[...xp].reverse().map((x) => [tanggal(x.mulai), x.xp])} /></Bagian>
          <Bagian judul="Pembagian sesi" ikon="perisai" nada="merah" ket="Sejak hari pertama">
            <Donat satuan="sesi" data={[{ nama: "Kekuatan", n: bagi.kekuatan, warna: "var(--d-emas)" }, { nama: "Kardio", n: bagi.kardio, warna: "var(--d-merah)" }, { nama: "Istirahat dan pulih", n: bagi.pulih, warna: "var(--d-ungu)" }, { nama: "Quest sampingan", n: bagi.sampingan, warna: "var(--d-hijau)" }]} />
          </Bagian>
          <Bagian judul="Atribut petualang" ikon="helm" nada="ungu" ket="28 hari terakhir"><Radar data={atr} /><Tabel kepala={["Atribut", "Nilai", "100 berarti"]} baris={atr.map((x) => [x.nama, x.nilai, x.ket])} /></Bagian>
        </div>

        <Bagian judul="Jejak harian" ikon="kompas" nada="emas">
          <PetaHari s={s} logs={logs} today={today} />
          <p className="legenda"><span><i style={{ background: "var(--h3)" }} />Latihan tercapai</span><span><i style={{ background: "var(--h2)" }} />Sebagian</span><span><i style={{ background: "var(--ungu)" }} />Istirahat</span><span><i style={{ boxShadow: "inset 0 0 0 2px var(--miss)" }} />Terlewat</span></p>
          <Tabel kepala={["Tanggal", "Status"]} baris={() => Object.keys(logs).sort().reverse().map((d) => [tanggal(d, { weekday: "long", day: "numeric", month: "long" }), { capai: "Latihan tercapai", sebagian: "Sebagian", istirahat: "Istirahat", netral: "Istirahat, tidak dihitung", lewat: "Terlewat", nanti: "Belum", luar: "" }[status(s, logs, d, today)]])} />
        </Bagian>
        <Bagian judul="Hari yang dihitung" ikon="menara" nada="ungu">
          <p className="legenda"><span><i style={{ background: "var(--emas)" }} />Latihan</span><span><i style={{ background: "var(--ungu)" }} />Istirahat, maksimal 3</span></p>
          <HariPerMinggu data={mg} />
          <Tabel kepala={["Minggu mulai", "Latihan", "Istirahat", "Terlewat"]} baris={[...mg].reverse().map((m) => [tanggal(m.mulai), m.capai, m.istirahat, m.lewat])} />
        </Bagian>

        <Bagian lebar judul="Tangga latihan" ikon="sasaran" nada="emas">
          <p className="muted">Setiap anak tangga menambah repetisi, set, atau berganti ke gerakan yang lebih sulit.</p>
          {pilih ? <>
            <div className="chips" role="group" aria-label="Pilih latihan">{ada.map((l) => <button key={l.id} aria-pressed={l.id === pilih} onClick={() => setId(l.id)}>{l.nama}</button>)}</div>
            <Tangga s={s} id={pilih} titik={titik} />
            <Tabel kepala={["Tanggal", "Tingkat", "Latihan", "Target"]} baris={[...titik].reverse().map((t) => [tanggal(t.date), t.lv + 1, t.label, t.target])} />
          </> : <p className="kosong">Muncul setelah latihan pertama selesai.</p>}
        </Bagian>

        <Bagian judul="Hari terkuat" ikon="menara" ket="Seberapa sering tiap hari tercapai"><BatangHari data={hr} /></Bagian>
        <Bagian judul="Menit aerobik" ikon="sepatu-bersayap" nada="hijau">
          <p className="muted">{kurang > 0 ? `Kurang ${kurang} menit lagi ke 150 menit minggu ini.` : "Target WHO 150 menit minggu ini tercapai."} Aktivitas berat seperti lari dihitung dua kali lipat.</p>
          <MenitAerobik data={mg} />
          <Tabel kepala={["Minggu mulai", "Menit"]} baris={[...mg].reverse().map((m) => [tanggal(m.mulai), m.menit])} />
        </Bagian>
        <Bagian lebar judul="Quest sampingan" ikon="peta" nada="merah" aksi={<button className="btn" onClick={() => setCatat({ date: today })}><Plus size={17} aria-hidden />Catat</button>}>
          {ekstra.length ? <>
            <p className="muted num">{ekstra.length} aktivitas, {jam.toLocaleString("id-ID")} menit{jarak ? `. Total jarak tercatat ${jarak.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km` : ""}.</p>
            <ul className="daftar">
              {ekstra.slice(0, semua ? undefined : 5).map((x) => (
                <li key={x.date + x.item.id}>
                  <div className="ekstra"><span className="bingkai"><Ikon n={ikonItem(x.item.id, x.item.label)} size={24} /></span><span><b>{x.item.label}</b><small className="num">{tanggal(x.date, { weekday: "long", day: "numeric", month: "long" })}. {x.item.target}{pace(x.item) && `, ${pace(x.item)}`}</small></span></div>
                  <button className="ikon" onClick={() => setCatat(x)} aria-label={`Ubah ${x.item.label}, ${tanggal(x.date)}`}><Pencil size={19} aria-hidden /></button>
                </li>
              ))}
            </ul>
            {ekstra.length > 5 && <button className="btn" style={{ justifySelf: "start" }} onClick={() => setSemua(!semua)}>{semua ? "Tampilkan 5 terakhir" : `Tampilkan semua (${ekstra.length})`}</button>}
          </> : <p className="kosong">Jogging dadakan, futsal, atau sepedaan? Catat lama dan jaraknya di sini, lalu ikut dihitung.</p>}
        </Bagian>
      </div>
      {catat && <CatatAktivitas date={catat.date} item={catat.item} tutup={() => setCatat(null)} />}
    </>
  );
}
