import test from "node:test";
import assert from "node:assert/strict";
import { LATIHAN, JENIS, TETAP, JADWAL_AWAL } from "../lib/program";
import { existsSync } from "node:fs";
import { ADEGAN, BANGUNAN, BENDA, PERAGA, TANAH, peraga, variasi } from "../lib/aset";
import { bersihSettings } from "../lib/periksa";
import * as e from "../lib/engine";
import * as r from "../lib/rpg";
import { atribut, pembagian, perHari, xpMingguan } from "../lib/dasbor";
import type { Logs, Rasa, Settings, Jenis } from "../lib/types";

const S = (o: Partial<Settings> = {}): Settings => ({
  nama: "Uji", startDate: "2026-12-28", mulai: "daftar", palang: false, jadwal: [...JADWAL_AWAL],
  kebiasaan: true, geser: {}, tukar: {}, susunan: {}, khusus: {}, pahlawan: "ksatria", hadiah: [], tebus: [], updatedAt: 1, ...o,
});
const jalani = (s: Settings, logs: Logs, date: string, rasa: Rasa | null = "pas", paksa?: Jenis, lewati: string[] = []) => {
  const l = e.buatHari(s, logs, date, paksa);
  l.items.forEach((i) => (i.done = !lewati.includes(i.id)));
  l.rasa = rasa;
  logs[date] = l;
  return l;
};

test("setiap latihan di jadwal punya definisi dan titik mulai yang sah", () => {
  for (const j of Object.values(JENIS)) for (const id of j.isi) assert.ok(LATIHAN[id] || TETAP[id], id);
  for (const l of Object.values(LATIHAN)) for (const i of Object.values(l.mulai)) assert.ok(l.tangga[i], l.id);
});

test("hari pertama sama dengan daftar pengguna", () => {
  const h = e.buatHari(S(), {}, "2026-12-28");
  const t = Object.fromEntries(h.items.map((i) => [i.id, `${i.label} ${i.target}`]));
  assert.equal(t.pushup, "Push-up 2 × 10 kali");
  assert.equal(t.squat, "Squat 2 × 10 kali");
  assert.equal(t.jack, "Jumping jack 2 × 25 kali");
  assert.equal(t.crunch, "Crunch perut 2 × 12 kali");
  assert.equal(t.plank, "Plank 4 × 45 detik");
});

test("rasa menentukan kecepatan naik", () => {
  const s = S(), dasar = LATIHAN.pushup.mulai.daftar;
  for (const [r, n] of [["ringan", 2], ["pas", 1], [null, 1], ["berat", 0]] as const) {
    const logs: Logs = {};
    jalani(s, logs, "2026-12-28", r);
    assert.equal(e.tingkat(s, logs, "2027-01-04").pushup, dasar + n);
  }
});

test("jogging tidak pernah melompat dan jarak sesi naik paling banyak sekitar 10%", () => {
  const s = S(), logs: Logs = {};
  jalani(s, logs, "2026-12-29", "ringan");
  assert.equal(e.tingkat(s, logs, "2027-01-02").jog, LATIHAN.jog.mulai.daftar + 1);
  const l2: Logs = {};
  jalani(s, l2, "2026-12-29");
  assert.equal(e.tingkat(s, l2, "2027-01-02").jog, LATIHAN.jog.mulai.daftar);
  jalani(s, l2, "2027-01-02");
  assert.equal(e.tingkat(s, l2, "2027-01-05").jog, LATIHAN.jog.mulai.daftar + 1);
  let terpanjang = 0;
  for (const st of LATIHAN.jog.tangga) {
    const km = (st.set * st.n * 8 + (st.set * st.jeda * 5) / 60) / 60;
    if (terpanjang) assert.ok(km / terpanjang <= 1.105, `${st.set}x${st.n}: ${(km / terpanjang).toFixed(3)}`);
    terpanjang = Math.max(terpanjang, km);
  }
});

test("dua kali terlewat menurunkan satu tingkat, jeda panjang menurunkan dua", () => {
  const s = S(), logs: Logs = {}, d = LATIHAN.pushup.mulai.daftar;
  jalani(s, logs, "2026-12-28", "pas", undefined, ["pushup"]);
  assert.equal(e.tingkat(s, logs, "2027-01-04").pushup, d);
  jalani(s, logs, "2027-01-04", "pas", undefined, ["pushup"]);
  assert.equal(e.tingkat(s, logs, "2027-01-11").pushup, d - 1);
  const l2: Logs = {};
  jalani(s, l2, "2026-12-28");
  assert.equal(e.tingkat(s, l2, "2027-01-18").squat, 3);
  assert.equal(e.tingkat(s, l2, "2027-01-19").squat, 1);
});

test("minggu ke-6 ringan dan tidak menaikkan tingkat", () => {
  const s = S(), logs: Logs = {}, senin6 = e.addDays("2026-12-28", 35);
  assert.ok(e.mingguRingan(s, senin6));
  assert.ok(!e.mingguRingan(s, e.addDays(senin6, 7)));
  const h = jalani(s, logs, senin6, "ringan");
  assert.equal(h.items.find((i) => i.id === "plank")!.target, "2 × 45 detik");
  assert.equal(e.tingkat(s, logs, e.addDays(senin6, 7)).plank, LATIHAN.plank.mulai.daftar);
});

test("istirahat dihitung sebagai progress, maksimal 3 hari seminggu", () => {
  const s = S(), logs: Logs = {};
  for (let i = 0; i < 4; i++) jalani(s, logs, e.addDays("2026-12-28", i), null, "istirahat");
  const today = "2026-12-31";
  assert.deepEqual([0, 1, 2, 3].map((i) => e.status(s, logs, e.addDays("2026-12-28", i), today)), ["istirahat", "istirahat", "istirahat", "netral"]);
  assert.equal(e.rentetan(s, logs, today).kini, 3);
  assert.equal(e.minggu(s, logs, "2026-12-28", today).konsistensi, 1);
});

test("rentetan tahan bolong sehari, putus setelah dua hari", () => {
  const s = S(), logs: Logs = {};
  jalani(s, logs, "2026-12-28");
  jalani(s, logs, "2026-12-30");
  assert.equal(e.rentetan(s, logs, "2026-12-30").kini, 2);
  jalani(s, logs, "2027-01-04");
  assert.equal(e.rentetan(s, logs, "2027-01-04").kini, 1);
});

test("tukar istirahat hanya kalau tidak membuat latihan sejenis berurutan", () => {
  const s = S();
  assert.equal(e.bisaTukar(s, {}, "2026-12-28"), null); // Rumahan ke Kamis: menempel Kalistenik Rabu
  assert.equal(e.bisaTukar(s, {}, "2026-12-29"), "2026-12-31"); // Jogging ke Kamis: aman
  assert.equal(e.bisaTukar(s, {}, "2026-12-30"), "2026-12-31"); // Kalistenik Rabu ke Kamis: aman
});

test("jadwal bawaan bersih dari peringatan", () => {
  assert.deepEqual(e.cekJadwal(JADWAL_AWAL), []);
  assert.equal(e.cekJadwal(["jogging", "jogging", "rumahan", "kalistenik", "boxing", "boxing", "boxing"]).length, 3);
});

test("timer: ronde boxing dan interval lari", () => {
  const s = S();
  const box = e.buatHari(s, {}, "2027-01-01").items.find((i) => i.id === "shadow")!;
  assert.deepEqual(e.segmen(s, box)!.map((x) => x.dtk), [120, 60, 120, 60, 120]);
  const jog = e.buatHari(s, {}, "2026-12-29").items.find((i) => i.id === "jog")!;
  assert.equal(e.segmen(s, jog)!.length, 10);
});

const K = (o: object) => ({ nama: "Sit-up", set: 2, n: 15, satuan: "kali" as const, sisi: false, jeda: 45, naik: 2, kardio: false, teks: "", sejak: "2026-12-28", ...o });

test("target yang ditulis selalu bisa dibaca kembali", () => {
  for (const l of Object.values(LATIHAN)) for (const st of l.tangga) for (const x of [st, e.keringanan(st)]) {
    const b = e.bacaTarget(l.id, e.teksTarget(l.id, x));
    assert.ok(b, `${l.id}: ${e.teksTarget(l.id, x)}`);
    assert.deepEqual([b.set, b.n, b.satuan, !!b.sisi], [x.set, x.n, x.satuan, !!x.sisi], l.id);
    if (l.id === "jog") assert.equal(b.jeda, x.jeda);
  }
});

test("latihan buatan sendiri ikut naik, dan naik 0 berarti tetap", () => {
  const s = S({ susunan: { rumahan: ["pushup", "c_situp"] }, khusus: { c_situp: K({}) } }), logs: Logs = {};
  const h = jalani(s, logs, "2026-12-28");
  assert.deepEqual(h.items.filter((i) => !i.id.startsWith("h_")).map((i) => i.id), ["pushup", "c_situp"]);
  assert.equal(e.buatHari(s, logs, "2027-01-04").items[1].target, "2 × 17 kali");
  s.khusus.c_situp.naik = 0;
  const t = e.buatHari(s, logs, "2027-01-04").items[1];
  assert.deepEqual([t.target, t.lv], ["2 × 15 kali", null]);
});

test("mengganti target bawaan mulai dari angka baru, bukan dari riwayat lama", () => {
  const s = S(), logs: Logs = {};
  jalani(s, logs, "2026-12-28");
  s.khusus.pushup = K({ nama: "Push-up", set: 3, n: 7, naik: 1, sejak: "2027-01-04" });
  assert.equal(e.buatHari(s, logs, "2027-01-04").items.find((i) => i.id === "pushup")!.target, "3 × 7 kali");
  jalani(s, logs, "2027-01-04");
  assert.equal(e.buatHari(s, logs, "2027-01-11").items.find((i) => i.id === "pushup")!.target, "3 × 8 kali");
});

test("aktivitas di luar to-do ikut dihitung", () => {
  const s = S(), logs: Logs = {}, hariItu = "2026-12-28";
  const jog = (menit: number) => e.itemAktivitas({ jenis: "jogging", nama: "Jogging", menit, km: 4.2, berat: true, kardio: true }, "ab12");
  const l = e.buatHari(s, logs, hariItu);
  logs[hariItu] = { ...l, items: [...l.items, jog(30)] };
  assert.equal(jog(30).target, "30 menit, 4,2 km");
  assert.equal(e.pace(jog(30)), "7:09 per km");
  assert.equal(e.status(s, logs, hariItu, "2026-12-30"), "capai");
  assert.equal(e.persen(logs[hariItu]), 0);
  assert.equal(e.minggu(s, logs, hariItu, "2026-12-30").menit, 60);
  assert.equal(e.tingkat(s, logs, "2027-01-02").jog, LATIHAN.jog.mulai.daftar);
  logs[hariItu] = { ...l, items: [...l.items, jog(10)] };
  assert.equal(e.status(s, logs, hariItu, "2026-12-30"), "sebagian");
});

test("quest memberi XP dan emas, istirahat dihargai setara", () => {
  const s = S(), logs: Logs = {};
  jalani(s, logs, "2026-12-28"); // 8 baris latihan + 3 kebiasaan
  assert.deepEqual(r.hadiahHari(s, logs, "2026-12-28", "2026-12-31"), { xp: 80 + 15 + 30, emas: 25 });
  jalani(s, logs, "2026-12-29", null, "istirahat");
  assert.deepEqual(r.hadiahHari(s, logs, "2026-12-29", "2026-12-31"), { xp: 60 + 15, emas: 25 });
  assert.deepEqual(r.hadiahHari(s, logs, "2026-12-30", "2026-12-31"), { xp: 0, emas: 0 });
});

test("monster kalah setelah 5 hari yang dihitung", () => {
  const s = S(), logs: Logs = {};
  for (let i = 0; i < 4; i++) jalani(s, logs, e.addDays("2026-12-28", i));
  assert.deepEqual([r.bosMinggu(s, logs, "2026-12-28", "2026-12-31").hp, r.petualang(s, logs, "2026-12-31").menang.length], [20, 0]);
  jalani(s, logs, "2027-01-01");
  const p = r.petualang(s, logs, "2027-01-01");
  assert.equal(p.bos.kalah, true);
  assert.equal(p.lencana.find((l) => l.id === "bos1")!.kini, 1);
});

test("minggu pertama yang mulai Jumat masih bisa dimenangkan", () => {
  const b = r.bosMinggu(S({ startDate: "2027-01-01" }), {}, "2026-12-28", "2027-01-01");
  assert.equal(b.maks, 60);
});

test("minggu ringan melawan Lendir, monster lain bergiliran sampai semuanya muncul", () => {
  const s = S(), t = "2027-12-31", ids = Array.from({ length: 24 }, (_, w) => r.bosMinggu(s, {}, e.addDays("2026-12-28", w * 7), t).monster.id);
  // Lima minggu pertama sama seperti versi sebelumnya, jadi riwayat lama tidak berubah.
  assert.deepEqual(ids.slice(0, 6), ["goblin", "kerangka", "golem", "mimik", "naga", "lendir"]);
  for (let w = 5; w < 24; w += 6) assert.equal(ids[w], "lendir");
  assert.equal(new Set(ids.slice(0, 13)).size, r.MONSTER.length);
  assert.equal(r.bosMinggu(s, {}, e.addDays("2026-12-28", 13 * 7), t).peringkat, 2);
});

test("semua gambar yang dirujuk kode benar-benar ada", () => {
  const perlu = [
    ...Object.keys(TANAH.pahlawan).flatMap((p) => ["avatar", "diam", "serang", "pose-diam", "pose-serang", "pose-menang", "pose-istirahat"].map((a) => `pahlawan/${p}/${a}.webp`)),
    ...Object.keys(TANAH.monster).flatMap((p) => ["avatar", "diam", "serang", "kena", "kalah", "pose-diam", "pose-serang", "pose-kalah"].map((a) => `monster/${p}/${a}.webp`)),
    ...Object.keys(PERAGA).flatMap((p) => [`latihan/${p}.webp`, `latihan/pose-${p}.webp`, `ikon/latihan-${p}.svg`]),
    ...Object.keys(BENDA).flatMap((b) => [`benda/${b}.webp`, `ikon/${b}.svg`]), ...[...Object.keys(TANAH.pahlawan), ...Object.keys(TANAH.monster)].map((x) => `ikon/${x}.svg`),
    ...Object.keys(ADEGAN).flatMap((a) => [`adegan/${a}.webp`, ...[0, 1, 2, 3, 4].map((i) => `adegan/${a}-${i}.webp`)]), "adegan/peta-quest.webp",
    ...Object.keys(BANGUNAN).map((b) => `bangunan/${b}.webp`), ...r.petualang(S(), {}, "2026-12-28").lencana.flatMap((l) => [`lencana/${l.ikon}.webp`, `lencana/${l.ikon}-terkunci.webp`]),
    ...["emas", "perak", "perunggu"].map((c) => `bingkai/cincin-${c}.svg`), "bingkai/sudut.svg", "bingkai/sudut-bawah.svg", "bingkai/pemisah.svg",
  ];
  assert.deepEqual(perlu.filter((f) => !existsSync(`public/aset/${f}`)), []);
  assert.deepEqual(r.MONSTER.map((m) => m.id).sort(), Object.keys(TANAH.monster).sort());
  assert.deepEqual(Object.keys(r.PAHLAWAN).sort(), Object.keys(TANAH.pahlawan).sort());
});

test("setiap latihan bawaan punya peraga, dan variasi diberi keterangan", () => {
  const ids = [...Object.keys(LATIHAN), ...Object.keys(TETAP).filter((i) => !i.startsWith("h_"))];
  assert.deepEqual(new Set(ids.map((i) => peraga(i))), new Set(Object.keys(PERAGA)));
  assert.equal(peraga("c_1", "Push-up lebar"), "push-up"); assert.equal(peraga("c_1", "Handstand"), null); assert.equal(peraga("h_tidur"), null);
  assert.equal(variasi("push-up", "Push-up"), false); assert.equal(variasi("push-up", "Diamond push-up"), true); assert.equal(variasi("push-up", "Push-up lutut"), true);
  assert.equal(variasi("superman", "Bird dog"), true); assert.equal(variasi("jogging", "Jogging 5,2 km"), false); assert.equal(variasi("plank", "Plank"), false);
});

test("delapan pahlawan lolos pemeriksaan, yang tidak dikenal kembali ke ksatria", () => {
  for (const p of Object.keys(TANAH.pahlawan)) assert.equal(bersihSettings({ ...S(), pahlawan: p })?.pahlawan, p);
  assert.equal(bersihSettings({ ...S(), pahlawan: "toString" })?.pahlawan, "ksatria");
});

test("level naik sesuai kurva dan penukaran mengurangi emas", () => {
  assert.deepEqual([r.hitungLevel(0).level, r.hitungLevel(99).level, r.hitungLevel(100).level, r.hitungLevel(250).level], [1, 1, 2, 3]);
  const s = S(), logs: Logs = {};
  jalani(s, logs, "2026-12-28");
  const a = r.petualang(s, logs, "2026-12-28").emas;
  s.tebus = [{ nama: "Film", harga: 30, date: "2026-12-28" }];
  assert.equal(r.petualang(s, logs, "2026-12-28").emas, a - 30);
});

test("dasbor: XP mingguan cocok dengan total, pembagian dan atribut wajar", () => {
  const s = S(), logs: Logs = {}, today = "2027-01-10";
  for (let i = 0; i < 14; i++) jalani(s, logs, e.addDays("2026-12-28", i));
  const mg = e.daftarMinggu(s, logs, today, 12);
  assert.equal(xpMingguan(s, logs, today, mg).reduce((a, x) => a + x.xp, 0), r.petualang(s, logs, today).xp);
  assert.deepEqual(pembagian(s, logs, today), { kekuatan: 4, kardio: 6, pulih: 4, sampingan: 0 });
  const a = Object.fromEntries(atribut(s, logs, today).map((x) => [x.nama, x.nilai]));
  assert.deepEqual([a.Kekuatan, a.Kelincahan, a.Pemulihan, a.Gizi, a.Disiplin], [100, 100, 100, 100, 100]);
  assert.deepEqual(perHari(s, logs, today), [100, 100, 100, 100, 100, 100, 100]);
  assert.deepEqual(perHari(s, {}, today), Array(7).fill(null));
  assert.ok(atribut(s, {}, today).every((x) => x.nilai === 0));
});
