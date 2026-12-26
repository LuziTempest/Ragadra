"use client";
import { motion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Check, Moon } from "lucide-react";
import { TARGET_WHO, addDays, diffDays, senin, status, tanggal, teksTarget, HARI, latihan, type Minggu, type Status } from "@/lib/engine";
import type { Logs, Settings } from "@/lib/types";

const pendek = (d: string) => tanggal(d, { day: "numeric", month: "short" });
type Tip = { x: number; y: number; judul: string; isi: string } | null;

/** Lebar sebenarnya, supaya teks grafik tidak mengecil di HP. */
function useLebar() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(520);
  useLayoutEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}
const Kotak = ({ tip }: { tip: Tip }) => tip && <div className="tip" role="status" style={{ left: tip.x, top: tip.y }}><b>{tip.judul}</b>{tip.isi}</div>;

type Baris = (string | number)[][];
/** Isinya baru dibuat saat dibuka, karena riwayat bisa ribuan baris. */
export function Tabel({ kepala, baris }: { kepala: string[]; baris: Baris | (() => Baris) }) {
  const [buka, setBuka] = useState(false);
  return (
    <details className="tabel" onToggle={(e) => setBuka(e.currentTarget.open)}><summary>Lihat sebagai tabel</summary>
      {buka && <div><table><thead><tr>{kepala.map((k) => <th key={k} scope="col">{k}</th>)}</tr></thead>
        <tbody>{(typeof baris === "function" ? baris() : baris).map((b, i) => <tr key={i}>{b.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
    </details>
  );
}

const batang = (x: number, y: number, w: number, h: number, r: number) =>
  h <= 0 ? "" : `M${x} ${y + h}V${y + Math.min(r, h)}Q${x} ${y} ${x + Math.min(r, w / 2)} ${y}H${x + w - Math.min(r, w / 2)}Q${x + w} ${y} ${x + w} ${y + Math.min(r, h)}V${y + h}Z`;

export function HariPerMinggu({ data }: { data: Minggu[] }) {
  const [ref, w] = useLebar();
  const [tip, setTip] = useState<Tip>(null);
  const H = w < 460 ? 220 : 290, kiri = 22, bawah = 26, atas = 18, s = (w - kiri) / data.length, bw = Math.min(30, s * 0.6);
  const y = (v: number) => atas + (H - atas - bawah) * (1 - v / 7), dasar = y(0);
  return (
    <div className="plot" ref={ref}>
      <svg viewBox={`0 0 ${w} ${H}`} role="group" aria-label="Hari latihan dan istirahat yang dihitung per minggu">
        {[0, 7].map((v) => <g key={v}><line x1={kiri} x2={w} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={0} y={y(v) + 4}>{v}</text></g>)}
        {data.map((d, i) => {
          const x = kiri + s * i + (s - bw) / 2, yl = y(d.capai), total = d.capai + d.istirahat, yt = y(total);
          const isi = `${d.capai} latihan, ${d.istirahat} istirahat, ${d.lewat} terlewat`;
          const buka = () => setTip({ x: Math.min(Math.max(x + bw / 2, 100), w - 100), y: yt, judul: `Minggu ${pendek(d.mulai)}`, isi });
          return (
            <g key={d.mulai}>
              <motion.g initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.45, delay: i * 0.03, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformBox: "view-box", transformOrigin: `0px ${dasar}px` }}>
                <path d={batang(x, yl, bw, dasar - yl, d.istirahat ? 0 : 4)} fill="var(--emas)" />
                <path d={batang(x, yt, bw, yl - yt - (d.capai ? 2 : 0), 4)} fill="var(--ungu)" />
              </motion.g>
              {i === data.length - 1 && total > 0 && <text className="val" x={x + bw / 2} y={yt - 6} textAnchor="middle">{total}</text>}
              {(data.length - 1 - i) % (w < 420 ? 3 : 2) === 0 && <text x={x + bw / 2} y={H - 6} textAnchor="middle">{pendek(d.mulai)}</text>}
              <rect className="hit" x={kiri + s * i} y={atas} width={s} height={H - atas - bawah} rx="8" tabIndex={0} role="img" aria-label={`Minggu ${pendek(d.mulai)}: ${isi}`}
                onMouseEnter={buka} onFocus={buka} onClick={buka} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />
            </g>
          );
        })}
      </svg>
      <Kotak tip={tip} />
    </div>
  );
}

export function MenitAerobik({ data }: { data: Minggu[] }) {
  const [ref, w] = useLebar();
  const [tip, setTip] = useState<Tip>(null);
  const maks = Math.max(180, ...data.map((d) => d.menit * 1.08));
  const H = w < 460 ? 220 : 290, kiri = 32, bawah = 26, atas = 18, s = (w - kiri) / data.length, bw = Math.min(30, s * 0.6);
  const y = (v: number) => atas + (H - atas - bawah) * (1 - v / maks), dasar = y(0);
  return (
    <div className="plot" ref={ref}>
      <svg viewBox={`0 0 ${w} ${H}`} role="group" aria-label="Menit aerobik per minggu dibanding target 150 menit">
        <line x1={kiri} x2={w} y1={dasar} y2={dasar} stroke="var(--line)" /><text x={0} y={dasar + 4}>0</text>
        {data.map((d, i) => {
          const x = kiri + s * i + (s - bw) / 2, yt = y(d.menit);
          const buka = () => setTip({ x: Math.min(Math.max(x + bw / 2, 100), w - 100), y: yt, judul: `${d.menit} menit`, isi: `Minggu ${pendek(d.mulai)}` });
          return (
            <g key={d.mulai}>
              <motion.path d={batang(x, yt, bw, dasar - yt, 4)} fill="var(--emas)" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.45, delay: i * 0.03, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformBox: "view-box", transformOrigin: `0px ${dasar}px` }} />
              {i === data.length - 1 && d.menit > 0 && <text className="val" x={x + bw / 2} y={yt - 6} textAnchor="middle">{d.menit}</text>}
              {(data.length - 1 - i) % (w < 420 ? 3 : 2) === 0 && <text x={x + bw / 2} y={H - 6} textAnchor="middle">{pendek(d.mulai)}</text>}
              <rect className="hit" x={kiri + s * i} y={atas} width={s} height={H - atas - bawah} rx="8" tabIndex={0} role="img" aria-label={`Minggu ${pendek(d.mulai)}: ${d.menit} menit`}
                onMouseEnter={buka} onFocus={buka} onClick={buka} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />
            </g>
          );
        })}
        <line x1={kiri} x2={w} y1={y(TARGET_WHO)} y2={y(TARGET_WHO)} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="5 4" pointerEvents="none" />
        <text className="val" x={0} y={y(TARGET_WHO) + 4}>150</text>
      </svg>
      <Kotak tip={tip} />
    </div>
  );
}

export function Tangga({ s, id, titik }: { s: Settings; id: string; titik: { date: string; lv: number; label: string; target: string }[] }) {
  const [ref, w] = useLebar();
  const [tip, setTip] = useState<Tip>(null);
  const l = latihan(s, id)!, t = l.tangga, H = 260, kiri = 26, bawah = 26, atas = 14;
  // Beberapa anak tangga di atas posisi sekarang cukup untuk memberi arah.
  const lvs = titik.map((p) => p.lv), min = Math.max(0, Math.min(...lvs) - 1), maks = Math.max(min + 3, Math.min(t.length - 1, Math.max(...lvs) + 2));
  const x = (i: number) => kiri + 14 + (titik.length === 1 ? 0 : (i / (titik.length - 1)) * (w - kiri - 32));
  const y = (v: number) => atas + (H - atas - bawah) * (1 - (v - min) / (maks - min));
  const d = titik.map((p, i) => (i ? `H${x(i)}V${y(p.lv)}` : `M${x(0)} ${y(p.lv)}`)).join("");
  const akhir = titik[titik.length - 1], lompat = Math.max(1, Math.ceil((maks - min) / 6));
  return (
    <div className="plot" ref={ref}>
      <svg viewBox={`0 0 ${w} ${H}`} role="group" aria-label={`Tingkat ${l.nama} dari waktu ke waktu`}>
        {Array.from({ length: maks - min + 1 }, (_, k) => min + k).filter((v) => (v - min) % lompat === 0).map((v) => (
          <g key={v}><line x1={kiri} x2={w} y1={y(v)} y2={y(v)} stroke="var(--line2)" /><text x={0} y={y(v) + 4}>{v + 1}</text></g>
        ))}
        <motion.path key={id} d={d} fill="none" stroke="var(--emas)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: "easeOut" }} />
        {titik.map((p, i) => {
          const buka = () => setTip({ x: Math.min(Math.max(x(i), 110), w - 110), y: y(p.lv), judul: `${p.label}, ${p.target}`, isi: `${pendek(p.date)}, tingkat ${p.lv + 1}` });
          return (
            <g key={p.date}>
              {(titik.length < 16 || i === titik.length - 1) && <circle cx={x(i)} cy={y(p.lv)} r={i === titik.length - 1 ? 6 : 4} fill="var(--emas)" stroke="var(--bg)" strokeWidth="2" />}
              <circle className="hit" cx={x(i)} cy={y(p.lv)} r="16" tabIndex={0} role="img" aria-label={`${pendek(p.date)}: tingkat ${p.lv + 1}, ${p.label} ${p.target}`} onMouseEnter={buka} onFocus={buka} onClick={buka} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />
            </g>
          );
        })}
        <text x={x(0)} y={H - 6} textAnchor="start">{pendek(titik[0].date)}</text>
        {titik.length > 1 && <text x={w} y={H - 6} textAnchor="end">{pendek(akhir.date)}</text>}
      </svg>
      <Kotak tip={tip} />
      {t[akhir.lv + 1] && <p className="muted" style={{ fontSize: ".95rem" }}>Anak tangga berikutnya: {t[akhir.lv + 1].nama.toLowerCase()}, {teksTarget(id, t[akhir.lv + 1])}.</p>}
    </div>
  );
}

const NAMA: Record<Status, string> = { capai: "Latihan tercapai", sebagian: "Sebagian", istirahat: "Istirahat dihitung", netral: "Istirahat tidak dihitung", lewat: "Terlewat", nanti: "Belum", luar: "Sebelum mulai" };
export function PetaHari({ s, logs, today }: { s: Settings; logs: Logs; today: string }) {
  const [ref, w] = useLebar();
  const [tip, setTip] = useState<Tip>(null);
  const muat = Math.max(8, Math.min(26, Math.floor((w - 34) / 34)));
  const jalan = Math.ceil((diffDays(senin(Object.keys(logs).sort()[0] ?? today), today) + 1) / 7);
  const n = Math.min(muat, Math.max(12, jalan)), awal = addDays(senin(today), -7 * (n - 1));
  return (
    <div className="plot" ref={ref}>
      <div className="peta-isi peta" style={{ "--n": n } as React.CSSProperties}>
        <span />
        {Array.from({ length: n }, (_, c) => { const d = addDays(awal, c * 7); return <span key={c} style={{ whiteSpace: "nowrap", width: 0 }}>{c === 0 || d.slice(5, 7) !== addDays(d, -7).slice(5, 7) ? (c === 0 && addDays(d, 7).slice(5, 7) !== d.slice(5, 7) ? "" : tanggal(d, { month: "short" })) : ""}</span>; })}
        {HARI.map((h, r) => [
          <span key={h}>{r % 2 === 0 ? h.slice(0, 3) : ""}</span>,
          ...Array.from({ length: n }, (_, c) => {
            const d = addDays(awal, c * 7 + r), st = status(s, logs, d, today);
            const buka = (e: React.SyntheticEvent<HTMLElement>) => { const b = e.currentTarget; setTip({ x: Math.min(Math.max(b.offsetLeft + b.offsetWidth / 2, 90), w - 90), y: b.offsetTop, judul: `${h}, ${tanggal(d)}`, isi: NAMA[st] }); };
            return (
              <button key={d} tabIndex={-1} className={st} aria-label={`${tanggal(d)}: ${NAMA[st]}`} onMouseEnter={buka} onClick={buka} onMouseLeave={() => setTip(null)}>
                {st === "istirahat" ? <Moon size={13} aria-hidden /> : st === "capai" ? <Check size={13} strokeWidth={3} aria-hidden /> : null}
              </button>
            );
          }),
        ])}
      </div>
      <Kotak tip={tip} />
    </div>
  );
}

/** Garis XP mingguan dengan isian lembut. */
export function GarisXP({ data }: { data: { mulai: string; xp: number }[] }) {
  const [ref, w] = useLebar();
  const [tip, setTip] = useState<Tip>(null);
  const H = w < 460 ? 250 : 330, kiri = 44, bawah = 28, atas = 20, puncak = Math.max(200, ...data.map((d) => d.xp)), maks = Math.ceil(puncak / 200) * 200;
  const s = (w - kiri - 14) / (data.length - 1), x = (i: number) => kiri + s * i, y = (v: number) => atas + (H - atas - bawah) * (1 - v / maks);
  const garis = data.map((d, i) => `${i ? "L" : "M"}${x(i)} ${y(d.xp)}`).join(""), z = data.length - 1;
  return (
    <div className="plot" ref={ref}>
      <svg viewBox={`0 0 ${w} ${H}`} role="group" aria-label="XP yang didapat per minggu">
        {[0, maks / 2, maks].map((v) => <g key={v}><line x1={kiri} x2={w} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeOpacity={v ? 0.5 : 1} /><text x={0} y={y(v) + 5}>{v}</text></g>)}
        <path d={`${garis}L${x(z)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--emas)" opacity=".18" />
        <motion.path d={garis} fill="none" stroke="var(--emas)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: "easeOut" }} />
        {data.map((d, i) => {
          const buka = () => setTip({ x: Math.min(Math.max(x(i), 90), w - 90), y: y(d.xp), judul: `${d.xp} XP`, isi: `Minggu ${pendek(d.mulai)}` });
          return (
            <g key={d.mulai}>
              <circle cx={x(i)} cy={y(d.xp)} r={i === z ? 6 : 4} fill="var(--emas)" stroke="var(--surface)" strokeWidth="2" />
              {i === z && d.xp > 0 && <text className="val" x={x(i) + 4} y={y(d.xp) - 12} textAnchor="end">{d.xp}</text>}
              {(z - i) % (w < 460 ? 4 : 2) === 0 && <text x={x(i)} y={H - 6} textAnchor={i === z ? "end" : "middle"}>{pendek(d.mulai)}</text>}
              <rect className="hit" x={x(i) - s / 2} y={atas} width={s} height={H - atas - bawah} tabIndex={0} role="img" aria-label={`Minggu ${pendek(d.mulai)}: ${d.xp} XP`} onMouseEnter={buka} onFocus={buka} onClick={buka} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />
            </g>
          );
        })}
      </svg>
      <Kotak tip={tip} />
    </div>
  );
}

/** Donat pembagian, nama dan angka ditulis di sampingnya. */
export function Donat({ data, satuan }: { data: { nama: string; n: number; warna: string }[]; satuan: string }) {
  const total = data.reduce((a, d) => a + d.n, 0), R = 70, K = 2 * Math.PI * R, isi = data.filter((d) => d.n), sela = isi.length > 1 ? 3 : 0;
  let mulai = 0;
  return (
    <div className="donat">
      <svg viewBox="0 0 200 200" role="img" aria-label={total ? data.map((d) => `${d.nama} ${d.n}`).join(", ") : "Belum ada sesi"}>
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--line2)" strokeWidth="32" />
        {isi.map((d) => {
          const p = (d.n / total) * K, o = mulai;
          mulai += p;
          return <motion.circle key={d.nama} cx="100" cy="100" r={R} fill="none" stroke={d.warna} strokeWidth="32" transform="rotate(-90 100 100)" strokeDashoffset={-o} initial={{ strokeDasharray: `0 ${K}` }} animate={{ strokeDasharray: `${Math.max(1, p - sela)} ${K}` }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />;
        })}
        <text x="100" y="106" textAnchor="middle" className="besar">{total}</text><text x="100" y="126" textAnchor="middle" className="ket">{satuan}</text>
      </svg>
      <ul>{data.map((d) => <li key={d.nama}><i style={{ background: d.warna }} /><span>{d.nama}</span><b className="num">{d.n}</b><small className="num">{total ? Math.round((d.n / total) * 100) : 0}%</small></li>)}</ul>
    </div>
  );
}

/** Radar atribut petualang, skala 0 sampai 100. */
export function Radar({ data }: { data: { nama: string; nilai: number; ket: string }[] }) {
  const n = data.length, R = 104, cx = 190, cy = 150;
  const t = (i: number, v: number) => { const a = (Math.PI * 2 * i) / n - Math.PI / 2; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v] as const; };
  const poli = (v: (i: number) => number) => data.map((_, i) => t(i, v(i)).join(",")).join(" ");
  return (
    <div className="plot radar">
      <svg viewBox="0 0 380 300" role="img" aria-label={data.map((d) => `${d.nama} ${d.nilai} dari 100`).join(", ")}>
        {[0.25, 0.5, 0.75, 1].map((v) => <polygon key={v} points={poli(() => v)} fill={v === 1 ? "var(--petak)" : "none"} stroke="var(--line)" strokeOpacity={v === 1 ? 1 : 0.6} style={{ paintOrder: "stroke" }} />).reverse()}
        {data.map((d, i) => { const [x, y] = t(i, 1); return <line key={d.nama} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" strokeOpacity=".6" />; })}
        <motion.polygon points={poli((i) => Math.max(0.02, data[i].nilai / 100))} fill="var(--emas)" fillOpacity=".28" stroke="var(--emas-tua)" strokeWidth="2.5" strokeLinejoin="round" initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformBox: "view-box", transformOrigin: `${cx}px ${cy}px` }} />
        {data.map((d, i) => {
          const [px, py] = t(i, Math.max(0.02, d.nilai / 100)), [x, y] = t(i, 1.17), a = Math.abs(x - cx) < 8 ? "middle" : x > cx ? "start" : "end";
          return <g key={d.nama}><circle cx={px} cy={py} r="4.5" fill="var(--emas-tua)" stroke="var(--surface)" strokeWidth="2" /><text x={x} y={y - 1} textAnchor={a}>{d.nama}</text><text className="val" x={x} y={y + 15} textAnchor={a}>{d.nilai}</text></g>;
        })}
      </svg>
    </div>
  );
}

/** Batang mendatar per hari dalam seminggu. */
export function BatangHari({ data }: { data: (number | null)[] }) {
  return (
    <ul className="batang-hari">
      {data.map((v, i) => (
        <li key={HARI[i]}><span>{HARI[i]}</span><span className="rel"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: (v ?? 0) / 100 }} transition={{ duration: 0.5, delay: i * 0.04 }} /></span><b className="num">{v === null ? "Belum" : `${v}%`}</b></li>
      ))}
    </ul>
  );
}
