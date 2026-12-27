"use client";
import { Check, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Adegan, GerakLatihan, Tokoh } from "./gerak";
import { Laga, type Pukulan } from "./laga";
import { CatatanVariasi, tempo } from "./peraga";
import { Timer } from "./timer";
import { Ikon } from "./ikon";
import { peraga, type IdAdegan } from "@/lib/aset";
import { AMBANG, caraLatihan, hari, itemLatihan, langkahItem, mingguRingan, persen, segmen, senin } from "@/lib/engine";
import { PAHLAWAN, bosMinggu, ikonItem } from "@/lib/rpg";
import { useApp } from "@/lib/store";
import type { Item, Rasa } from "@/lib/types";

export const RASA: { id: Rasa; nama: string; ket: string }[] = [
  { id: "ringan", nama: "Ringan", ket: "Naik lebih cepat" },
  { id: "pas", nama: "Pas", ket: "Naik bertahap" },
  { id: "berat", nama: "Berat", ket: "Ulangi dulu" },
];

/** Memandu satu sesi dari latihan pertama sampai terakhir: peraga, set, jeda, lalu centang otomatis. */
export function Sesi({ date, adegan, tutup }: { date: string; adegan: IdAdegan; tutup: () => void }) {
  const { settings: s, logs, aksi, rpg, today } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const log = hari(s, logs, date), semua = itemLatihan(log);
  // Urutan dikunci saat sesi dibuka. Yang sudah dicentang tidak diulang.
  const [antre] = useState(() => semua.filter((i) => !i.done).map((i) => i.id));
  const [ke, setKe] = useState(0), [serang, setSerang] = useState<Pukulan | null>(null), [awalXp] = useState(rpg.xp), [lewat, setLewat] = useState(0);
  const item = semua.find((i) => i.id === antre[ke]), bos = bosMinggu(s, logs, senin(date), today);
  const [hpAwal, setHpAwal] = useState(bos.hp);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);

  const lanjut = useCallback(() => { setSerang(null); setKe((k) => k + 1); ref.current?.scrollTo(0, 0); }, []);
  const selesai = () => {
    if (!item || serang) return;
    setHpAwal(bos.hp);
    aksi.centang(date, item.id, true);
    setSerang({ id: Date.now(), hp: -1, teks: "" });
  };
  // HP baru diketahui setelah centang tersimpan.
  const pukulan = useMemo<Pukulan | null>(() => serang && { id: serang.id, hp: bos.hp, teks: hpAwal > bos.hp ? `-${hpAwal - bos.hp}` : "Kena!" }, [serang, bos.hp, hpAwal]);
  const habis = ke >= antre.length, xp = rpg.xp - awalXp;

  return (
    <dialog ref={ref} className="sesi malam" aria-label="Sesi latihan" onCancel={(e) => { e.preventDefault(); tutup(); }}>
      <header>
        <ol aria-label="Urutan latihan">{antre.map((id, i) => { const x = semua.find((y) => y.id === id); return <li key={id} className={i === ke ? "kini" : x?.done ? "sudah" : ""} aria-current={i === ke ? "step" : undefined}><Ikon n={ikonItem(id, x?.label)} size={34} /><span className="sr">{x?.label}{x?.done ? ", selesai" : ""}</span></li>; })}</ol>
        <button className="ikon" onClick={tutup} aria-label="Tutup sesi"><X aria-hidden /></button>
      </header>
      {habis || !item ? (
        <div className="akhir">
          <div className="layar"><Adegan id={adegan} kosong bara /><Tokoh jenis="pahlawan" id={s.pahlawan} aksi="menang" balik /></div>
          <div className="isi">
            <h2>{lewat ? "Sesi selesai" : "Quest tuntas!"}</h2>
            <p>{xp > 0 ? `Kamu mendapat ${xp} XP. ` : ""}{lewat ? `${lewat} latihan dilewati dan masih bisa dicentang nanti.` : "Semua latihan hari ini selesai."}</p>
            {persen(log) >= AMBANG && !mingguRingan(s, date) && <><h3>Seberapa berat pertarungannya?</h3><div className="pilih3">{RASA.map((x) => <button key={x.id} aria-pressed={log.rasa === x.id} onClick={() => aksi.rasa(date, log.rasa === x.id ? null : x.id)}>{x.nama}<small>{x.ket}</small></button>)}</div></>}
            <button className="btn utama besar" onClick={tutup}>Kembali ke daftar quest</button>
          </div>
        </div>
      ) : <Langkah key={item.id} item={item} date={date} adegan={adegan} nomor={`${ke + 1} dari ${antre.length}`} selesai={selesai} lewati={() => { setLewat((n) => n + 1); lanjut(); }}
        duel={serang && <Laga hero={s.pahlawan} namaHero={s.nama || PAHLAWAN[s.pahlawan].tokoh} monster={bos.monster.id} namaMonster={bos.monster.nama} hp={hpAwal} maks={bos.maks} adegan={adegan} pukulan={pukulan} mulaiSerang onSelesai={lanjut} />} />}
    </dialog>
  );
}

function Langkah({ item, date, adegan, nomor, selesai, lewati, duel }: { item: Item; date: string; adegan: IdAdegan; nomor: string; selesai: () => void; lewati: () => void; duel: React.ReactNode }) {
  const { settings: s } = useApp();
  const p = peraga(item.id, item.label), st = langkahItem(s, item), cara = caraLatihan(s, item.id);
  const seg = useMemo(() => segmen(s, { ...item, done: false }), [s, item]);
  const [set, setSet] = useState(1), [jeda, setJeda] = useState(false), [kerja, setKerja] = useState(true), [jalan, setJalan] = useState(false);
  const ulang = st?.satuan === "kali" ? st : null, istirahat = ulang ? jeda : !kerja;
  const mulaiJeda = useMemo(() => (ulang ? [{ nama: "Istirahat", dtk: ulang.jeda || 30, kerja: false }] : []), [ulang?.jeda]); // eslint-disable-line react-hooks/exhaustive-deps
  const berikut = () => { setJeda(false); setSet((n) => n + 1); };
  // Jalan kaki saat selingan lari, duduk di api unggun saat jeda biasa.
  const gerak = istirahat ? (item.id === "jog" ? "jalan-santai" : "istirahat") : p;
  return (
    <div className="langkah">
      <div className="layar">
        {duel ?? <><Adegan id={adegan} kosong />{gerak ? <GerakLatihan key={gerak} id={gerak} durasi={tempo(gerak)} /> : <Tokoh jenis="pahlawan" id={s.pahlawan} aksi="diam" balik />}</>}
      </div>
      <div className="isi">
        <p className="muted num">Latihan {nomor}</p>
        <h2>{item.label}</h2>
        <p className="target num">{item.target}</p>
        {p && !istirahat && <CatatanVariasi id={p} nama={item.label} />}
        {ulang ? (
          <>
            {ulang.set > 1 && <ol className="titik-set" aria-label={`Set ${set} dari ${ulang.set}`}>{Array.from({ length: ulang.set }, (_, i) => <li key={i} className={i + 1 < set || (jeda && i + 1 === set) ? "sudah" : i + 1 === set ? "kini" : ""}>{i + 1}</li>)}</ol>}
            {jeda ? <><Timer key={set} segmen={mulaiJeda} otomatis selesai={berikut} tamat="Istirahat selesai" /><button className="btn utama besar" onClick={berikut}>Lanjut ke set {set + 1}</button></>
              : <button className="btn utama besar" disabled={!!duel} onClick={() => (set < ulang.set ? setJeda(true) : selesai())}><Check aria-hidden />{ulang.set > 1 ? `Set ${set} selesai` : "Selesai"}</button>}
          </>
        ) : (
          <>
            {seg && <Timer segmen={seg} onKerja={(k, j) => { setKerja(k); setJalan(j); }} selesai={selesai} tamat="Waktu habis" />}
            <button className={`btn ${seg ? "" : "utama besar"}`} disabled={!!duel} onClick={selesai}><Check aria-hidden />{seg && jalan ? "Selesaikan sekarang" : "Tandai selesai"}</button>
          </>
        )}
        {cara.length > 0 && <details open className="cara"><summary>Cara melakukannya</summary><ol>{cara.map((c) => <li key={c}>{c}</li>)}</ol></details>}
        <button className="lewati" disabled={!!duel} onClick={lewati}>Lewati latihan ini<ChevronRight size={18} aria-hidden /></button>
        <span className="sr">{date}</span>
      </div>
    </div>
  );
}
