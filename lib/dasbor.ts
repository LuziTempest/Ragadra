import { addDays, diffDays, dow, itemTambahan, status, type Minggu } from "./engine";
import { bosMinggu, hadiahHari, XP } from "./rpg";
import type { Logs, Settings } from "./types";

/** XP yang didapat setiap minggu, termasuk hadiah monster. */
export const xpMingguan = (s: Settings, logs: Logs, today: string, mg: Minggu[]) =>
  mg.map((m) => {
    let xp = 0;
    for (let i = 0; i < 7; i++) xp += hadiahHari(s, logs, addDays(m.mulai, i), today).xp;
    return { mulai: m.mulai, xp: xp + (xp && bosMinggu(s, logs, m.mulai, today).kalah ? XP.bos : 0) };
  });

/** Pembagian sesi yang tercapai. */
export function pembagian(s: Settings, logs: Logs, today: string) {
  const n = { kekuatan: 0, kardio: 0, pulih: 0, sampingan: 0 };
  for (const [d, l] of Object.entries(logs)) {
    const st = status(s, logs, d, today), ada = l.items.some((i) => i.done && !i.id.startsWith("h_") && !i.id.startsWith("x_"));
    n.sampingan += itemTambahan(l).filter((i) => i.done).length;
    if (st === "istirahat") n.pulih++;
    else if (ada && (st === "capai" || st === "sebagian") && l.type !== "istirahat") {
      if (l.type === "rumahan" || l.type === "kalistenik") n.kekuatan++;
      else if (l.type === "pemulihan") n.pulih++;
      else n.kardio++;
    }
  }
  return n;
}

/** Atribut 0 sampai 100 dari 28 hari terakhir, dibanding patokan mingguan yang wajar. */
export function atribut(s: Settings, logs: Logs, today: string) {
  const awal = Object.keys(logs).sort()[0] ?? today, hari = Math.max(7, Math.min(28, diffDays(awal, today) + 1)), pekan = hari / 7;
  let kuat = 0, boxing = 0, menit = 0, tidur = 0, gizi = 0, dihitung = 0, hitung = 0;
  for (let i = 0; i < hari; i++) {
    const d = addDays(today, -i), l = logs[d], st = status(s, logs, d, today);
    if (st === "capai" || st === "istirahat") dihitung++;
    if (st !== "netral" && st !== "nanti" && st !== "luar") hitung++;
    if (!l) continue;
    const ya = (id: string) => l.items.some((x) => x.id === id && x.done);
    if (st === "capai" && (l.type === "rumahan" || l.type === "kalistenik")) kuat++;
    if (ya("shadow") || l.items.some((x) => x.id.startsWith("x_boxing") && x.done)) boxing++;
    if (ya("h_tidur")) tidur++;
    if (ya("h_makan")) gizi++;
    if (ya("h_minum")) gizi++;
    menit += l.items.reduce((a, x) => a + (x.done ? x.mnt : 0), 0);
  }
  const p = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100);
  return [
    { nama: "Kekuatan", nilai: p(kuat / (2 * pekan)), ket: "2 sesi kekuatan seminggu" },
    { nama: "Stamina", nilai: p(menit / (150 * pekan)), ket: "150 menit aerobik seminggu" },
    { nama: "Kelincahan", nilai: p(boxing / pekan), ket: "1 sesi boxing seminggu" },
    { nama: "Pemulihan", nilai: p(tidur / hari), ket: "Tidur 7 jam setiap malam" },
    { nama: "Gizi", nilai: p(gizi / (2 * hari)), ket: "Sayur, buah, dan air setiap hari" },
    { nama: "Disiplin", nilai: p(hitung ? dihitung / hitung : 0), ket: "Hari yang tercapai" },
  ];
}

/** Persentase hari yang tercapai untuk Senin sampai Minggu. null = belum ada data. */
export function perHari(s: Settings, logs: Logs, today: string) {
  const a = Array.from({ length: 7 }, () => ({ capai: 0, n: 0 })), dari = Object.keys(logs).sort()[0];
  if (dari) for (let d = dari; d <= today; d = addDays(d, 1)) {
    const st = status(s, logs, d, today);
    if (st === "nanti" || st === "luar" || st === "netral") continue;
    a[dow(d)].n++;
    if (st === "capai" || st === "istirahat") a[dow(d)].capai++;
  }
  return a.map((x) => (x.n ? Math.round((x.capai / x.n) * 100) : null));
}
