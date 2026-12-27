"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bagian, Spanduk } from "@/components/bagian";
import { Adegan, GerakLatihan, Tokoh, type Aksi } from "@/components/gerak";
import { Ikon, type NamaIkon } from "@/components/ikon";
import { Laga, type Pukulan } from "@/components/laga";
import { CatatanVariasi, Panggung, tempo } from "@/components/peraga";
import { ADEGAN, BANGUNAN, BENDA, PERAGA, peraga, type IdAdegan, type IdBangunan, type IdBenda, type IdPeraga } from "@/lib/aset";
import { hari, isiKelompok, itemLatihan, langkah, latihan, teksTarget, tingkat } from "@/lib/engine";
import { JENIS, LATIHAN, TETAP, URUTAN_JENIS } from "@/lib/program";
import { KISAH, MONSTER, PAHLAWAN, type Pahlawan } from "@/lib/rpg";
import { useApp } from "@/lib/store";

const BAB: { id: string; nama: string; ikon: NamaIkon }[] = [
  { id: "latihan", nama: "Peraga latihan", ikon: "sasaran" },
  { id: "pahlawan", nama: "Pahlawan", ikon: "helm" },
  { id: "monster", nama: "Monster", ikon: "tengkorak-mahkota" },
  { id: "benda", nama: "Benda", ikon: "peti-harta" },
  { id: "tempat", nama: "Tempat", ikon: "peta" },
];

export default function Kitab() {
  const [bab, setBab] = useState("latihan");
  useEffect(() => { const b = new URLSearchParams(location.search).get("bab"); if (BAB.some((x) => x.id === b)) setBab(b!); }, []);
  const pilih = (id: string) => { setBab(id); history.replaceState(null, "", id === "latihan" ? "/kitab" : `/kitab?bab=${id}`); };
  return (
    <>
      <Spanduk adegan="barak"><h1>Kitab Ragadra</h1><p>Pelajari gerakan latihan, lalu kenali semua tokoh, benda, dan tempat di petualanganmu.</p></Spanduk>
      <div className="bab" role="group" aria-label="Bab kitab">{BAB.map((b) => <button key={b.id} aria-pressed={bab === b.id} onClick={() => pilih(b.id)}><Ikon n={b.ikon} size={40} />{b.nama}</button>)}</div>
      {bab === "latihan" ? <BabLatihan /> : bab === "pahlawan" ? <BabPahlawan /> : bab === "monster" ? <BabMonster /> : bab === "benda" ? <BabBenda /> : <BabTempat />}
    </>
  );
}

/** Kebalikan dari peraga(): id program untuk satu gerakan. */
const ID_PROGRAM = Object.fromEntries([...Object.keys(TETAP), ...Object.keys(LATIHAN)].flatMap((i) => { const p = peraga(i); return p ? [[p, i]] : []; })) as Record<IdPeraga, string>;

function BabLatihan() {
  const { settings: s, logs, today } = useApp();
  const awal = itemLatihan(hari(s, logs, today)).find((i) => !i.done && peraga(i.id, i.label));
  const [id, setId] = useState<IdPeraga>((awal && peraga(awal.id, awal.label)) || "push-up"), [dekat, setDekat] = useState<IdPeraga | null>(null);
  const atas = useRef<HTMLDivElement>(null);
  const prog = ID_PROGRAM[id], l = latihan(s, prog), lv = l ? tingkat(s, logs, today)[prog] : null, cara = l?.cara.length ? l.cara : LATIHAN[prog]?.cara ?? TETAP[prog]?.cara ?? [];
  const pada = URUTAN_JENIS.filter((j) => isiKelompok(s, j).includes(prog)), kini = l && lv !== null && lv !== undefined ? langkah(s, prog, lv, today) : null;
  return (
    <>
      <div ref={atas} className="panggung-kitab">
        <Bagian judul={PERAGA[id]} ikon="sasaran" className="tanpa-isi"><Panggung key={id} id={id} adegan={pada[0] ? KISAH[pada[0]].adegan : "barak"} /></Bagian>
        <Bagian judul="Cara melakukannya" ikon="gulungan" nada="hijau">
          <ol className="cara-daftar">{cara.map((c) => <li key={c}>{c}</li>)}</ol>
          {kini && l && <p>Targetmu sekarang <b>{kini.nama}, {teksTarget(prog, kini)}</b>, tingkat {lv! + 1} dari {l.tangga.length}.</p>}
          {kini && <CatatanVariasi id={id} nama={kini.nama} />}
          {l && lv !== null && <ol className="anak-tangga" aria-label="Tangga latihan">{[...new Set(l.tangga.map((t) => t.nama))].map((n) => { const i = l.tangga.findIndex((t) => t.nama === n), j = l.tangga.findLastIndex((t) => t.nama === n); return <li key={n} className={lv! > j ? "sudah" : lv! >= i ? "kini" : ""} aria-current={lv! >= i && lv! <= j ? "step" : undefined}>{n}</li>; })}</ol>}
          <p className="muted">{pada.length ? `Ada di hari ${pada.map((j) => JENIS[j].nama.toLowerCase()).join(", ")}.` : "Belum ada di jadwalmu. Tambahkan dari Atur, bagian Isi latihan."}</p>
        </Bagian>
      </div>
      <Bagian judul="Semua gerakan" ikon="kitab" ket="Pilih satu untuk melihatnya di panggung.">
        <ul className="galeri">{(Object.keys(PERAGA) as IdPeraga[]).map((p) => (
          <li key={p}><button aria-pressed={p === id} onMouseEnter={() => setDekat(p)} onMouseLeave={() => setDekat(null)} onFocus={() => setDekat(p)} onBlur={() => setDekat(null)}
            onClick={() => { setId(p); atas.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }}>
            {dekat === p ? <GerakLatihan id={p} durasi={tempo(p)} /> : <span className="peraga">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/aset/latihan/pose-${p}.webp`} alt="" loading="lazy" /></span>}
            <b>{PERAGA[p]}</b></button></li>
        ))}</ul>
      </Bagian>
    </>
  );
}

const JURUS: { id: Aksi; nama: string }[] = [{ id: "diam", nama: "Siaga" }, { id: "serang", nama: "Serang" }, { id: "menang", nama: "Menang" }, { id: "istirahat", nama: "Istirahat" }];
function BabPahlawan() {
  const { settings: s, aksi } = useApp();
  const [id, setId] = useState<Pahlawan>(s.pahlawan), [a, setA] = useState<Aksi>("diam"), h = PAHLAWAN[id];
  return (
    <>
      <div className="panggung-kitab">
        <Bagian judul={h.tokoh} ikon="helm" className="tanpa-isi">
          <div className="layar tokoh-besar malam"><Adegan id={a === "istirahat" ? "api-unggun" : "gerbang-naga"} kosong bara /><Tokoh key={id} jenis="pahlawan" id={id} aksi={a} balik label={`${h.tokoh}, ${h.nama}`} onSelesai={() => setA("diam")} /></div>
        </Bagian>
        <Bagian judul={h.nama} ikon="perisai" nada="merah">
          <p className="besar">{h.ket}.</p>
          <div className="pilih4" role="group" aria-label="Gerakan">{JURUS.map((j) => <button key={j.id} aria-pressed={a === j.id} onClick={() => setA(j.id)}>{j.nama}</button>)}</div>
          <button className="btn utama besar" disabled={s.pahlawan === id} onClick={() => { aksi.atur({ pahlawan: id }); setA("menang"); }}>{s.pahlawan === id ? "Pahlawanmu saat ini" : `Pakai ${h.tokoh}`}</button>
          <p className="muted">Mengganti pahlawan tidak mengubah XP, level, atau emasmu.</p>
        </Bagian>
      </div>
      <Bagian judul="Semua pahlawan" ikon="mahkota"><ul className="galeri tinggi g8">{(Object.keys(PAHLAWAN) as Pahlawan[]).map((p) => (
        <li key={p}><button aria-pressed={p === id} onClick={() => { setId(p); setA("serang"); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/aset/pahlawan/${p}/pose-${s.pahlawan === p ? "menang" : "diam"}.webp`} alt="" loading="lazy" /><b>{PAHLAWAN[p].tokoh}</b><small>{PAHLAWAN[p].nama}</small></button></li>
      ))}</ul></Bagian>
    </>
  );
}

function BabMonster() {
  const { settings: s, rpg } = useApp();
  const [id, setId] = useState(rpg.bos.monster.id), [hp, setHp] = useState(100), [pukul, setPukul] = useState<Pukulan | null>(null), [sibuk, setSibuk] = useState(false);
  const m = MONSTER.find((x) => x.id === id)!, kali = (i: string) => rpg.menang.filter((b) => b.monster.id === i).length, minggu = rpg.bos.monster.id === id;
  const ganti = (i: typeof id) => { setId(i); setHp(100); setPukul(null); setSibuk(false); };
  return (
    <>
      <div className="panggung-kitab">
        <Bagian judul="Duel latihan" ikon="pedang-silang" nada="merah" className="duel">
          <Laga key={id} hero={s.pahlawan} namaHero={s.nama || PAHLAWAN[s.pahlawan].tokoh} monster={id} namaMonster={m.nama} hp={hp} maks={100} adegan="arena" pukulan={pukul} onSelesai={() => setSibuk(false)} />
          <button className="btn utama besar" disabled={sibuk} onClick={() => { if (hp <= 0) { setHp(100); setPukul(null); return; } const n = hp - 20; setSibuk(true); setHp(n); setPukul({ id: Date.now(), hp: n, teks: "-20" }); }}><Ikon n="pedang-silang" size={28} />{hp <= 0 ? "Ulangi duel" : "Serang"}</button>
          <p className="muted">Cuma latihan. HP monster mingguanmu tidak berubah.</p>
        </Bagian>
        <Bagian judul={m.nama} ikon="kitab" nada="ungu">
          <p className="besar">{m.kisah}</p>
          <dl className="tiga"><div><dt>Kali dikalahkan</dt><dd className="num">{kali(id)}</dd></div></dl>
          <p className="muted">{minggu ? "Ini monstermu minggu ini." : id === "lendir" ? "Muncul di minggu ringan, setiap enam minggu sekali." : "Gilirannya datang di minggu yang akan datang."}</p>
        </Bagian>
      </div>
      <Bagian judul="Semua monster" ikon="tengkorak-mahkota" nada="merah" ket={`${new Set(rpg.menang.map((b) => b.monster.id)).size} dari ${MONSTER.length} jenis sudah dikalahkan.`}>
        <ul className="galeri tinggi g6">{MONSTER.map((x) => <li key={x.id}><button aria-pressed={x.id === id} onClick={() => ganti(x.id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/aset/monster/${x.id}/pose-${x.id === id ? "serang" : kali(x.id) ? "kalah" : "diam"}.webp`} alt="" loading="lazy" /><b>{x.nama}</b><small>{kali(x.id) ? `Dikalahkan ${kali(x.id)} kali` : rpg.bos.monster.id === x.id ? "Minggu ini" : "Belum dikalahkan"}</small></button></li>)}</ul>
      </Bagian>
    </>
  );
}

function BabBenda() {
  const { rpg } = useApp();
  return (
    <>
      <Bagian judul="Benda dan perlengkapan" ikon="peti-harta" ket="Gambar kecil yang kamu temui di seluruh aplikasi.">
        <ul className="galeri">{(Object.keys(BENDA) as IdBenda[]).map((b) => <li key={b}><span className="kartu-benda"><Ikon n={b} size={92} /><b>{BENDA[b]}</b></span></li>)}</ul>
      </Bagian>
      <Bagian judul="Lencana" ikon="piala" nada="ungu" ket="Terbuka sendiri dari latihanmu.">
        <ul className="lencana">{rpg.lencana.map((l) => { const d = l.kini >= l.target; return <li key={l.id} className={d ? "" : "kunci"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="medali" src={`/aset/lencana/${l.ikon}${d ? "" : "-terkunci"}.webp`} alt="" loading="lazy" /><b>{l.nama}</b><small>{l.ket}</small></li>; })}</ul>
      </Bagian>
    </>
  );
}

function BabTempat() {
  return (
    <>
      <Bagian judul="Pemandangan" ikon="kompas" ket="Tempatnya berganti mengikuti jenis latihan hari itu.">
        <ul className="pemandangan-kitab">{(Object.keys(ADEGAN) as IdAdegan[]).map((a) => <li key={a} className="malam"><Adegan id={a} bara /><span><b>{ADEGAN[a].nama}</b>{ADEGAN[a].ket}</span></li>)}
          <li className="malam peta-kecil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/aset/adegan/peta-quest.webp" alt="" loading="lazy" /><span><b>Peta Quest</b>Perjalananmu dari tenda ke gua</span></li></ul>
      </Bagian>
      <Bagian judul="Bangunan" ikon="menara" nada="merah" ket="Tekan untuk pergi ke tempatnya.">
        <ul className="galeri tinggi g6">{(Object.keys(BANGUNAN) as IdBangunan[]).map((b) => <li key={b}><Link href={BANGUNAN[b].href} onClick={(e) => { if (BANGUNAN[b].href.startsWith("/kitab")) { e.preventDefault(); location.href = BANGUNAN[b].href; } }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/aset/bangunan/${b}.webp`} alt="" loading="lazy" /><b>{BANGUNAN[b].nama}</b><small>{BANGUNAN[b].ket}</small></Link></li>)}</ul>
      </Bagian>
    </>
  );
}
