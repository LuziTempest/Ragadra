"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Adegan, Tokoh, muat, useHidup, type Aksi } from "./gerak";
import type { IdAdegan, IdMonster, IdPahlawan } from "@/lib/aset";

export interface Pukulan { id: number; hp: number; teks: string }

/**
 * Arena duel. Setiap `pukulan` baru membuat pahlawan menyerang, lalu monster kena atau tumbang.
 * `hp` yang tampil baru berkurang saat pedang mengenai sasaran.
 */
export function Laga({ hero, namaHero, monster, namaMonster, hp, maks, adegan, pukulan, istirahat, mulaiSerang, onSelesai, children }: {
  hero: IdPahlawan; namaHero: string; monster: IdMonster; namaMonster: string; hp: number; maks: number; adegan: IdAdegan; pukulan?: Pukulan | null; istirahat?: boolean; mulaiSerang?: boolean; onSelesai?: () => void; children?: React.ReactNode;
}) {
  const { hidup, tampak } = useHidup();
  const tenang: Aksi = istirahat ? "istirahat" : "diam";
  const [aH, setH] = useState<Aksi>(tenang), [aM, setM] = useState<Aksi>("diam"), [lihat, setLihat] = useState(hp), [angka, setAngka] = useState<Pukulan | null>(null), [guncang, setGuncang] = useState(0);
  const jam = useRef<ReturnType<typeof setTimeout>[]>([]), lalu = useRef(mulaiSerang ? 0 : pukulan?.id ?? 0), main = useRef(false);

  useEffect(() => { for (const a of ["kena", "kalah"]) muat(`/aset/monster/${monster}/${a}.webp`); muat(`/aset/pahlawan/${hero}/serang.webp`); }, [monster, hero]);
  useEffect(() => () => jam.current.forEach(clearTimeout), []);
  // Tanpa pukulan (misalnya centang dilepas), HP langsung mengikuti.
  useEffect(() => { if (!main.current) setLihat(hp); }, [hp]);

  const akhir = useRef(onSelesai);
  useEffect(() => { akhir.current = onSelesai; });
  const serang = useCallback((p: Pukulan) => {
    main.current = true;
    jam.current.forEach(clearTimeout);
    setH("serang"); setM("diam");
    jam.current = [
      setTimeout(() => { setLihat(p.hp); setAngka(p); setGuncang((x) => x + 1); setM(p.hp > 0 ? "kena" : "kalah"); }, hidup ? 460 : 60),
      setTimeout(() => setH(p.hp > 0 ? tenang : "menang"), hidup ? 920 : 400),
      setTimeout(() => { main.current = false; setM(p.hp > 0 ? "diam" : "kalah"); setLihat(p.hp); akhir.current?.(); }, hidup ? 1400 : 500),
      setTimeout(() => setAngka(null), 1500),
    ];
  }, [hidup, tenang]);
  useEffect(() => { if (pukulan && pukulan.id !== lalu.current) { lalu.current = pukulan.id; serang(pukulan); } }, [pukulan, serang]);
  useEffect(() => { if (!main.current) { setH(hp > 0 || maks === 0 ? tenang : "menang"); setM(hp > 0 ? "diam" : "kalah"); } }, [hp, maks, tenang]);

  const tumbang = lihat <= 0;
  return (
    <div className="laga">
      <Adegan id={adegan} kosong />
      <div key={guncang} className={guncang ? "panggung guncang" : "panggung"}>
        <Tokoh jenis="pahlawan" id={hero} aksi={aH} balik className="kiri" />
        {!tumbang || aM === "kalah" ? <Tokoh jenis="monster" id={monster} aksi={aM} className={tumbang ? "kanan roboh" : "kanan"} /> : null}
        {angka && tampak && <b key={angka.id} className="angka-kena" aria-hidden>{angka.teks}</b>}
      </div>
      <div className="papan-hp">
        <span><b>{namaHero}</b></span>
        <span className="lawan"><b>{namaMonster}</b><small className="num">{tumbang ? "Kalah" : `${lihat}/${maks}`}</small>
          <span className="bilah hp" role="progressbar" aria-label={`HP ${namaMonster}`} aria-valuenow={lihat} aria-valuemin={0} aria-valuemax={maks}><i style={{ transform: `scaleX(${maks ? lihat / maks : 0})` }} /></span></span>
      </div>
      {children}
    </div>
  );
}
