"use client";
import { ArrowLeftRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useState } from "react";
import { Adegan, GerakLatihan, useHidup } from "./gerak";
import { PERAGA, variasi, type IdAdegan, type IdPeraga } from "@/lib/aset";

/** Lama satu putaran gerakan, detik. Gerakan tahan dan kardio punya tempo sendiri. */
const TEMPO: Partial<Record<IdPeraga, number>> = { "push-up": 2.6, squat: 2.6, crunch: 2.4, superman: 3, lunge: 3, "glute-bridge": 2.8, "leg-raise": 3, "pull-up": 3, "pike-push-up": 2.8, "row-ransel": 2.4, "jumping-jack": 1.1, "lompat-tali": 0.8, jogging: 0.8, "jalan-cepat": 0.9, "jalan-santai": 1.4, "shadow-boxing": 1.2, plank: 3, "side-plank": 3, pemanasan: 2, pendinginan: 3.4, peregangan: 3.6, istirahat: 2 };
export const tempo = (id: IdPeraga) => TEMPO[id] ?? 1.6;
const DIHITUNG = new Set<IdPeraga>(["push-up", "squat", "crunch", "superman", "lunge", "glute-bridge", "leg-raise", "pull-up", "pike-push-up", "row-ransel", "jumping-jack", "lompat-tali"]);
const LAJU = [{ n: 1.8, nama: "Pelan" }, { n: 1, nama: "Normal" }, { n: 0.65, nama: "Cepat" }];

export function CatatanVariasi({ id, nama }: { id: IdPeraga; nama: string }) {
  return variasi(id, nama) ? <p className="muted">Gambar memperagakan gerakan dasarnya, {PERAGA[id].toLowerCase()}. Latihanmu adalah variasi <b>{nama.toLowerCase()}</b>, jadi ikuti petunjuk tertulisnya.</p> : null;
}

/** Panggung peraga dengan tempo, jeda, dan langkah per gambar. */
export function Panggung({ id, adegan = "barak" }: { id: IdPeraga; adegan?: IdAdegan }) {
  const { hidup } = useHidup();
  const [jalan, setJalan] = useState(true), [laju, setLaju] = useState(1), [balik, setBalik] = useState(false), [b, setB] = useState(0), [n, setN] = useState(0);
  const putar = jalan && hidup;
  const geser = (d: number) => { setJalan(false); setB((x) => (x + d + 12) % 12); };
  return (
    <div className="panggung-latihan">
      <div className="layar">
        <Adegan id={adegan} kosong />
        <GerakLatihan key={id} id={id} balik={balik} durasi={tempo(id) * laju} bingkai={putar ? undefined : b} onUlang={() => setN((x) => x + 1)} />
        {DIHITUNG.has(id) && putar && <span className="hitung num" aria-hidden><b>{n + 1}</b>ulangan</span>}
      </div>
      <div className="kendali" role="group" aria-label="Kendali peraga">
        <button type="button" className="ikon" onClick={() => geser(-1)} aria-label="Gambar sebelumnya"><ChevronLeft aria-hidden /></button>
        <button type="button" className="ikon utama" onClick={() => { setJalan(!putar); setN(0); }} aria-label={putar ? "Jeda peraga" : "Putar peraga"} disabled={!hidup}>{putar ? <Pause aria-hidden /> : <Play aria-hidden />}</button>
        <button type="button" className="ikon" onClick={() => geser(1)} aria-label="Gambar berikutnya"><ChevronRight aria-hidden /></button>
        <button type="button" className="ikon" onClick={() => setBalik(!balik)} aria-pressed={balik} aria-label="Balik arah"><ArrowLeftRight aria-hidden /></button>
        <span className="laju" role="group" aria-label="Kecepatan">{LAJU.map((l) => <button key={l.n} type="button" aria-pressed={laju === l.n} onClick={() => { setLaju(l.n); setJalan(true); }} disabled={!hidup}>{l.nama}</button>)}</span>
      </div>
    </div>
  );
}
