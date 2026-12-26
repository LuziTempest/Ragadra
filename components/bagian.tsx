import { Rpg, type NamaIkon } from "./ikon";

export type Nada = "emas" | "merah" | "ungu" | "hijau";

/** Satu segmen halaman: bingkai, lambang, judul, dan tombolnya. Nada membedakan jenis isinya. */
export function Bagian({ judul, ikon, nada = "emas", ket, aksi, lebar, urut, children }: {
  judul: string; ikon: NamaIkon; nada?: Nada; ket?: string; aksi?: React.ReactNode; lebar?: boolean; urut?: number; children: React.ReactNode;
}) {
  return (
    <section className={`bagian nada-${nada} ${lebar ? "lebar" : ""}`} style={urut ? ({ "--u": urut } as React.CSSProperties) : undefined}>
      <header className="kepala-bagian">
        <span className="lambang"><Rpg n={ikon} size={24} /></span>
        <div><h2>{judul}</h2>{ket && <p>{ket}</p>}</div>
        {aksi}
      </header>
      <div className="isi-bagian">{children}</div>
    </section>
  );
}

/** Dua naga mengapit permata, memisahkan kelompok besar di satu halaman. */
export function Pemisah() {
  return <div className="pemisah" aria-hidden="true"><i /><Rpg n="nagaLaut" size={44} /><b /><Rpg n="nagaLaut" size={44} style={{ transform: "scaleX(-1)" }} /><i /></div>;
}

const ADEGAN: Record<string, { makhluk: NamaIkon; warna: string; teman: NamaIkon; api?: boolean }> = {
  quest: { makhluk: "wyvern", warna: "#d2583f", teman: "benteng" },
  jurnal: { makhluk: "nagaLaut", warna: "#5fa8a0", teman: "mantra" },
  progres: { makhluk: "nagaDuri", warna: "#d2583f", teman: "kuda" },
  hadiah: { makhluk: "nagaDuri", warna: "#d9822b", teman: "peti", api: true },
  atur: { makhluk: "gargoyle", warna: "#8f8577", teman: "nagaPerisai" },
};

/** Spanduk pembuka halaman dengan naga dan latar pegunungan. */
export function Spanduk({ adegan, children }: { adegan: keyof typeof ADEGAN | string; children: React.ReactNode }) {
  const a = ADEGAN[adegan];
  return (
    <header className={`spanduk ${a.api ? "berapi" : ""}`}>
      <svg className="latar" viewBox="0 0 1200 240" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
        <circle cx="985" cy="92" r="120" fill="var(--cahaya)" opacity=".12" /><circle cx="985" cy="92" r="74" fill="var(--cahaya)" opacity=".16" />
        <path d="M430 240 L560 120 L620 168 L742 58 L842 172 L912 116 L1012 190 L1104 96 L1200 176 V240Z" fill="var(--tanah2)" opacity=".75" />
        <path d="M742 58 L772 92 L748 104 L722 90Z M1104 96 L1128 116 L1106 126 L1086 114Z" fill="var(--ink2)" opacity=".5" />
        <path d="M0 240 V214 Q200 176 420 208 T820 200 T1200 206 V240Z" fill="var(--tanah)" />
        {[[690, 214, 40], [734, 222, 30], [880, 214, 36], [1176, 216, 34]].map(([x, y, w]) => <svg key={x} x={x} y={y - w} width={w} height={w} color="var(--pohon)"><Rpg n="pinus" size={w} /></svg>)}
      </svg>
      <span className="teman"><Rpg n={a.teman} size="100%" /></span>
      <span className="makhluk" style={{ color: a.warna }}><Rpg n={a.makhluk} size="100%" /></span>
      {a.api && <span className="bara" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ right: `${4 + ((i * 37) % 22)}%`, animationDelay: `${-i * 0.7}s`, animationDuration: `${4 + (i % 4)}s` }} />)}</span>}
      <div className="isi-spanduk">{children}</div>
    </header>
  );
}
