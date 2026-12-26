"use client";
import { Spanduk } from "@/components/bagian";
import { CatatAktivitas } from "@/components/aktivitas";
import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { HARI, addDays, hari, isTambahan, itemTambahan, mingguKe, mingguRingan, namaLatihan, senin, tanggal } from "@/lib/engine";
import { JENIS, KEBIASAAN, URUTAN_JENIS } from "@/lib/program";
import { useApp } from "@/lib/store";
import type { Item } from "@/lib/types";

/** Urutan baris: pemanasan, semua latihan per jenis, pendinginan, istirahat, kebiasaan. */
const URUT = [...new Set(["pemanasan", "jalancepat", ...URUTAN_JENIS.flatMap((j) => JENIS[j].isi).filter((i) => i !== "pendinginan" && i !== "istirahat"), "pullup", "pendinginan", "istirahat", ...KEBIASAAN])];

export default function Lembar() {
  const { settings: s, logs, today, aksi } = useApp();
  const [awal, setAwal] = useState(senin(today));
  const kolom = useMemo(() => Array.from({ length: 7 }, (_, i) => hari(s, logs, addDays(awal, i))), [s, logs, awal]);
  const [catat, setCatat] = useState<{ date: string; item?: Item } | null>(null);
  const baris = useMemo(() => {
    const ada = new Set(kolom.flatMap((k) => k.items.map((i) => i.id)).filter((i) => !isTambahan(i)));
    const baru = [...ada].filter((i) => !URUT.includes(i)), tutup = URUT.indexOf("pendinginan");
    return [...URUT.slice(0, tutup), ...baru.filter((i) => !i.startsWith("h_")), ...URUT.slice(tutup), ...baru.filter((i) => i.startsWith("h_"))].filter((i) => ada.has(i));
  }, [kolom]);
  const beres = kolom.reduce((a, k) => a + k.items.filter((i) => i.done).length, 0), semua = kolom.reduce((a, k) => a + k.items.length, 0);

  // Di layar sempit, langsung tampilkan kolom hari ini.
  const wadah = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = wadah.current, th = w?.querySelector<HTMLElement>("thead th.ini"), kiri = w?.querySelector<HTMLElement>("thead th");
    if (w) w.scrollLeft = th && kiri ? th.offsetLeft - kiri.offsetWidth : 0;
  }, [awal]);

  return (
    <>
      <Spanduk adegan="jurnal">
        <div>
          <h1>Jurnal mingguan</h1>
          <p className="muted">Minggu ke-{mingguKe(s, awal)}{mingguRingan(s, awal) ? " (minggu ringan)" : ""}, {tanggal(awal)} sampai {tanggal(addDays(awal, 6))}. <span className="num">{beres} dari {semua}</span> tercentang.</p>
        </div>
        <div className="baris">
          <button className="btn kotak" aria-label="Minggu sebelumnya" onClick={() => setAwal(addDays(awal, -7))}><ChevronLeft aria-hidden /></button>
          <button className="btn" onClick={() => setAwal(senin(today))} disabled={awal === senin(today)}>Minggu ini</button>
          <button className="btn kotak" aria-label="Minggu berikutnya" onClick={() => setAwal(addDays(awal, 7))}><ChevronRight aria-hidden /></button>
        </div>
      </Spanduk>

      <div className="lembar" ref={wadah} tabIndex={0} role="region" aria-label="Tabel latihan mingguan, bisa digeser ke samping">
        <table>
          <thead>
            <tr>
              <th scope="col">Latihan</th>
              {kolom.map((k, i) => <th key={k.date} scope="col" className={k.date === today ? "ini" : ""}>{HARI[i]} {Number(k.date.slice(8))}<small>{JENIS[k.type].ringkas}</small></th>)}
            </tr>
          </thead>
          <tbody>
            {baris.map((id) => {
              const contoh = kolom.flatMap((k) => k.items).find((i) => i.id === id)!, nama = namaLatihan(s, id) ?? contoh.label;
              return (
                <tr key={id}>
                  <th scope="row">{nama}</th>
                  {kolom.map((k, i) => {
                    const it = k.items.find((x) => x.id === id), rest = k.type === "istirahat";
                    return (
                      <td key={k.date} className={rest ? "rest" : ""}>
                        {it && (
                          <button className="sel" role="checkbox" aria-checked={it.done} disabled={k.date > today} onClick={() => aksi.centang(k.date, id)} aria-label={`${it.label}, ${HARI[i]}, ${it.target}`}>
                            <span className="kotakcek">{it.done && <Check size={16} strokeWidth={3.5} aria-hidden />}</span>
                            {!id.startsWith("h_") && !["pemanasan", "jalancepat", "pendinginan", "peregangan", "istirahat"].includes(id) && <span>{it.label !== nama && id !== "jog" && <>{it.label}<br /></>}{it.target}</span>}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            <tr>
              <th scope="row">Quest sampingan</th>
              {kolom.map((k, i) => (
                <td key={k.date} className={k.type === "istirahat" ? "rest" : ""}>
                  {itemTambahan(k).map((x) => <button key={x.id} className="sel" onClick={() => setCatat({ date: k.date, item: x })} aria-label={`Ubah ${x.label}, ${HARI[i]}, ${x.target}`}><span className="teksel">{x.label}</span><span>{x.target}</span></button>)}
                  {k.date <= today && !itemTambahan(k).length && <button className="sel plus" onClick={() => setCatat({ date: k.date })} aria-label={`Catat aktivitas lain, ${HARI[i]}`}><Plus size={20} aria-hidden /></button>}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ marginTop: 14 }}>Target hari yang akan datang bisa berubah mengikuti hasil latihanmu sebelum hari itu.</p>
      {catat && <CatatAktivitas date={catat.date} item={catat.item} tutup={() => setCatat(null)} />}
    </>
  );
}
