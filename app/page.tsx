"use client";
import { BatteryLow, BriefcaseBusiness, CalendarClock, ChevronLeft, ChevronRight, Info, Minus, Moon, Pencil, Play, Plus, Thermometer, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bagian, Spanduk } from "@/components/bagian";
import { CatatAktivitas } from "@/components/aktivitas";
import { Ikon } from "@/components/ikon";
import { Bulat, Dialog, Kertas } from "@/components/kecil";
import { PetaQuest } from "@/components/lintasan";
import { KartuBos } from "@/components/petualang";
import { UbahHari } from "@/components/penyunting";
import { CatatanVariasi, Panggung, tempo } from "@/components/peraga";
import { RASA, Sesi } from "@/components/sesi";
import { Timer } from "@/components/timer";
import { Adegan, GerakLatihan, Tokoh } from "@/components/gerak";
import { peraga } from "@/lib/aset";
import { useTampilan } from "@/lib/tampilan";
import { AMBANG, HARI, MENIT_TAMBAHAN, addDays, bisaTukar, caraLatihan, dow, durasi, hari, itemKebiasaan, itemLatihan, itemTambahan, jenisHari, latihan as definisi, menitTambahan, mingguKe, mingguRingan, minggu, pace, persen, segmen, senin, status, tanggal, teksTarget, type Status } from "@/lib/engine";
import { JENIS } from "@/lib/program";
import { KISAH, XP, bosMinggu, hadiahHari, ikonItem, xpItem } from "@/lib/rpg";
import { useApp } from "@/lib/store";
import type { Item } from "@/lib/types";

const KET: Record<Status, string> = { capai: "tercapai", sebagian: "sebagian", istirahat: "istirahat", netral: "istirahat, belum dicentang", lewat: "terlewat", nanti: "belum", luar: "sebelum mulai" };
export default function HariIni() {
  const { settings: s, logs, today, aksi, rpg } = useApp();
  const [pilih, setPilih] = useState<string | null>(null);
  const date = pilih ?? today;
  const [rinci, setRinci] = useState<string | null>(null);
  const [dlgIstirahat, setDlg] = useState(false);
  const [ubah, setUbah] = useState<{ buka?: string } | null>(null);
  const [catat, setCatat] = useState<{ item?: Item } | null>(null);
  const [pesta, setPesta] = useState(0), [sesi, setSesi] = useState(false);

  const log = useMemo(() => hari(s, logs, date), [s, logs, date]);
  const latihan = itemLatihan(log), biasa = itemKebiasaan(log), ekstra = itemTambahan(log);
  const n = latihan.filter((i) => i.done).length, p = persen(log);
  const rest = log.type === "istirahat", ringan = mingguRingan(s, date);
  const kisah = KISAH[log.type], bos = bosMinggu(s, logs, senin(date), today), dapat = hadiahHari(s, logs, date, today);
  const pekan = Array.from({ length: 7 }, (_, i) => addDays(senin(date), i));
  const r = rpg.rentet, m = minggu(s, logs, senin(today), today);
  const mnt = durasi(s, log);

  // Rayakan hanya saat centang terakhir baru saja terjadi di hari yang sama.
  const lalu = useRef({ date, p });
  useEffect(() => {
    if (lalu.current.date === date && lalu.current.p < 1 && p === 1 && !rest) setPesta((x) => x + 1);
    lalu.current = { date, p };
  }, [date, p, rest]);

  const itemRinci = log.items.find((i) => i.id === rinci);
  const kapan = date === today ? "Hari ini" : HARI[dow(date)];

  return (
    <>
      <Kertas tampil={pesta} />
      <Spanduk adegan={kisah.adegan} ikut>
        <p className="muted">{s.nama ? `Halo, ${s.nama}. ` : ""}{HARI[dow(date)]}, {tanggal(date)}</p>
        <h1>{kisah.judul}</h1>
        <p>{kisah.cerita}</p>
        <p className="muted">
          {kapan} {JENIS[log.type].nama.toLowerCase()}. {rest ? "Tidur cukup dan makan yang baik." : `${latihan.length} langkah, sekitar ${mnt} menit.`}
          {" "}Minggu ke-{Math.max(1, mingguKe(s, date))}{ringan ? ", minggu ringan: volume diturunkan supaya badan pulih." : "."}
        </p>
        {date <= today && (
          <div className="baris">
            {rest ? <button className="btn utama besar" onClick={() => latihan[0] && aksi.centang(date, latihan[0].id)}><Ikon n="api-unggun" size={26} />{p ? "Batalkan centang istirahat" : "Catat istirahat hari ini"}</button>
              : p < 1 ? <button className="btn utama besar" onClick={() => setSesi(true)}><Play size={20} fill="currentColor" aria-hidden />{n ? "Lanjutkan sesi" : "Mulai sesi"}</button>
              : <span className="lulus"><Ikon n="piala" size={34} />Semua latihan selesai</span>}
          </div>
        )}
      </Spanduk>

      <div className="bagian nada-emas minggu"><div className="pekan-nav">
        <span>{senin(date) === senin(today) ? "Minggu ini" : `${tanggal(pekan[0], { day: "numeric", month: "short" })} sampai ${tanggal(pekan[6], { day: "numeric", month: "short" })}`}</span>
        {date !== today && <button className="btn" style={{ minHeight: 44, padding: "4px 14px" }} onClick={() => setPilih(null)}>Hari ini</button>}
        <button className="ikon" aria-label="Minggu sebelumnya" onClick={() => setPilih(addDays(date, -7))}><ChevronLeft aria-hidden /></button>
        <button className="ikon" aria-label="Minggu berikutnya" onClick={() => { const d = addDays(date, 7); setPilih(d === today ? null : d); }}><ChevronRight aria-hidden /></button>
      </div>
      <div className="pekan" role="group" aria-label="Pilih hari">
        {pekan.map((d) => {
          const st = status(s, logs, d, today), jenis = jenisHari(s, logs, d);
          return (
            <button key={d} className={d === today ? "ini" : ""} aria-pressed={d === date} onClick={() => setPilih(d === today ? null : d)}
              aria-label={`${HARI[dow(d)]}, ${JENIS[jenis].nama}, ${KET[st]}`}>
              <span className={`tanda ${st}`}><Ikon n={KISAH[jenis].ikon} size={20} polos /></span>
              {HARI[dow(d)].slice(0, 3)}
            </button>
          );
        })}
      </div>
      </div>

      <div className="dua">
        <aside className="sisi">
          <Bagian judul={bos.mulai < senin(today) ? "Monster minggu itu" : "Monster minggu ini"} ikon="tengkorak-mahkota" className="duel dulu" nada="merah"><KartuBos key={bos.mulai} bos={bos} adegan={kisah.adegan} lewat={bos.mulai < senin(today)} /></Bagian>
          <PetaQuest langkah={latihan.length} selesai={n} pahlawan={s.pahlawan} tujuan={bos.monster.id} istirahat={rest}
            label={rest ? `Berkemah di api unggun, ${p ? "sudah dihitung" : "belum dicentang"}` : `Peta quest: ${n} dari ${latihan.length} langkah selesai`}>
            {rest ? <strong style={{ fontSize: "1.15rem" }}>{p ? "Istirahat dihitung" : "Waktunya berkemah"}</strong>
              : <><strong className="num">{n}/{latihan.length}</strong><span>{p === 1 ? "Quest tuntas" : p < AMBANG && menitTambahan(log) >= MENIT_TAMBAHAN ? "Tercapai lewat quest sampingan" : p >= AMBANG ? "Quest tercapai" : n ? `${Math.ceil(latihan.length * AMBANG) - n} lagi untuk tercapai` : "Mulai dari tenda"}</span></>}
          </PetaQuest>
          <Bagian judul="Catatan perjalanan" ikon="kompas" nada="hijau" className="perjalanan">
            <dl className="tiga"><div><dt>Beruntun</dt><dd className="num">{r.kini}</dd></div><div><dt>Latihan minggu ini</dt><dd className="num">{m.capai}</dd></div><div><dt>Istirahat minggu ini</dt><dd className="num">{m.istirahat}</dd></div></dl>
            {dapat.xp > 0 && <p>{date === today ? "Hari ini" : "Hari itu"} memberimu {dapat.xp} XP{dapat.emas ? ` dan ${dapat.emas} emas` : ""}.</p>}
            <div className="layar jaga malam"><Adegan id="gerbang-naga" kosong bara /><Tokoh jenis="pahlawan" id={s.pahlawan} aksi={p === 1 && !rest ? "menang" : rest ? "istirahat" : "diam"} balik /></div>
          </Bagian>
        </aside>

        <section aria-label="Daftar latihan">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div className="tumpuk" key={date + log.type} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
              <Bagian judul={rest ? "Berkemah" : "Daftar quest"} ikon={kisah.ikon} nada={rest ? "ungu" : "emas"} aksi={<button className="btn" onClick={() => setUbah({})}><Pencil size={17} aria-hidden />Ubah</button>}>
              <Daftar items={latihan} rest={rest} date={date} buka={setRinci} />

              {rest && log.before && (
                <div className="pita sihir">
                  <p>{log.alasan ? `Alasan: ${log.alasan.toLowerCase()}. ` : ""}Latihan {JENIS[log.before.type].nama.toLowerCase()} disimpan, rentetanmu aman.</p>
                  <button className="btn" onClick={() => aksi.batalIstirahat(date)}><Undo2 size={18} aria-hidden />Batalkan istirahat</button>
                </div>
              )}
              {!rest && p >= AMBANG && (
                <div className="pita" role="group" aria-label="Rasa latihan">
                  <h3>Seberapa berat pertarungannya?</h3>
                  <div className="pilih3">
                    {RASA.map((x) => <button key={x.id} aria-pressed={log.rasa === x.id} onClick={() => aksi.rasa(date, log.rasa === x.id ? null : x.id)}>{x.nama}<small>{x.ket}</small></button>)}
                  </div>
                  {ringan && <p style={{ fontSize: ".95rem" }}>Minggu ringan tidak menaikkan tingkat.</p>}
                </div>
              )}
              {date > today && <p className="muted" style={{ marginTop: 14 }}>Bisa dicentang mulai {HARI[dow(date)]}. Targetnya bisa berubah mengikuti latihan sebelumnya.</p>}
              {date <= today && (
                <div className="aksi2">
                  <button className="btn" onClick={() => setCatat({})}><Ikon n="peta" size={20} />Catat aktivitas lain</button>
                  {!rest && <button className="btn sihir" onClick={() => setDlg(true)}><Moon size={18} aria-hidden />Istirahat seharian</button>}
                </div>
              )}
              </Bagian>
              {ekstra.length > 0 && (
                <Bagian judul="Quest sampingan" ikon="peta" nada="merah">
                  <ul className="daftar">
                    {ekstra.map((i) => (
                      <li key={i.id}>
                        <div className="ekstra"><span className="bingkai"><Ikon n={ikonItem(i.id, i.label)} size={24} /></span><span><b>{i.label}</b><small className="num">{i.target}{pace(i) && `, ${pace(i)}`}{!i.done && " (tidak dihitung, centangnya dilepas di spreadsheet)"}</small></span></div>
                        <button className="ikon" onClick={() => setCatat({ item: i })} aria-label={`Ubah ${i.label}`}><Pencil size={19} aria-hidden /></button>
                      </li>
                    ))}
                  </ul>
                </Bagian>
              )}

              {biasa.length > 0 && <Bagian judul="Ramuan harian" ikon="mangkuk-sayur" nada="ungu" ket="Kebiasaan sehat yang menjaga tenagamu."><Daftar ramuan items={biasa} date={date} buka={setRinci} /></Bagian>}
              <Catatan key={date} awal={log.catatan} simpan={(v) => aksi.catat(date, v)} />
            </motion.div>
          </AnimatePresence>
        </section>
      </div>

      {itemRinci && <Rinci key={itemRinci.id} item={itemRinci} date={date} ubah={() => { setUbah({ buka: itemRinci.id }); setRinci(null); }} tutup={() => setRinci(null)} />}
      {sesi && <Sesi key={date} date={date} adegan={kisah.adegan} tutup={() => setSesi(false)} />}
      {ubah && <UbahHari date={date} awalBuka={ubah.buka} tutup={() => setUbah(null)} />}
      {catat && <CatatAktivitas date={date} item={catat.item} tutup={() => setCatat(null)} />}
      {dlgIstirahat && <Istirahat date={date} tutup={() => setDlg(false)} />}
    </>
  );
}

function Daftar({ items, date, buka, rest, ramuan }: { items: Item[]; date: string; buka: (id: string) => void; rest?: boolean; ramuan?: boolean }) {
  const { aksi, today } = useApp(), { peraga: mode } = useTampilan();
  // Latihan berikutnya diperagakan bergerak, yang lain cukup posenya.
  const giliran = date <= today ? items.find((i) => !i.done)?.id : undefined;
  return (
    <ul className={`daftar ${rest || ramuan ? "sihir-baris" : ""}`}>
      {items.map((i) => (
        <li key={i.id}>
          <button className="cek" role="checkbox" aria-checked={i.done} disabled={date > today} onClick={() => aksi.centang(date, i.id)}>
            <Bulat on={i.done} /><span className="bingkai">{(() => { const g = mode === "tanpa" ? null : peraga(i.id, i.label); return g && mode === "hidup" && i.id === giliran ? <GerakLatihan id={g} durasi={tempo(g)} /> : <Ikon n={ikonItem(i.id, i.label)} size="100%" polos={mode === "tanpa"} />; })()}</span><span className="isi"><b><span className="coret">{i.label}</span></b><small>{i.target}</small></span><span className="xp">+{xpItem(i.id)} XP</span>
          </button>
          <button className="ikon" onClick={() => buka(i.id)} aria-label={`Cara dan timer ${i.label}`}><Info size={21} aria-hidden /></button>
        </li>
      ))}
    </ul>
  );
}

function Catatan({ awal, simpan }: { awal: string; simpan: (v: string) => void }) {
  const [v, setV] = useState(awal);
  return (
    <Bagian judul="Catatan petualang" ikon="gulungan" nada="hijau"><div className="field">
      <label htmlFor="catatan" className="sr">Catatan</label>
      <textarea id="catatan" value={v} maxLength={500} onChange={(e) => setV(e.target.value)} onBlur={() => v !== awal && simpan(v)} placeholder="Misalnya: lutut kiri agak pegal" />
    </div></Bagian>
  );
}

function Rinci({ item, date, tutup, ubah }: { item: Item; date: string; tutup: () => void; ubah: () => void }) {
  const { settings: s, logs, aksi, today } = useApp();
  const g = peraga(item.id, item.label);
  const l = definisi(s, item.id), cara = caraLatihan(s, item.id);
  const seg = useMemo(() => segmen(s, { ...item, done: false }), [s, item.id, item.lv, item.target, date]); // eslint-disable-line react-hooks/exhaustive-deps
  const lanjut = l && item.lv !== null ? l.tangga[item.lv + 1] : null;
  return (
    <Dialog judul={item.label} tutup={tutup}>
      {g && <Panggung id={g} adegan={KISAH[hari(s, logs, date).type].adegan} />}
      <p style={{ fontSize: "1.15rem", fontWeight: 600 }}>{item.target}</p>
      {g && <CatatanVariasi id={g} nama={item.label} />}
      {seg && date <= today && <Timer key={item.target} segmen={seg} selesai={() => aksi.centang(date, item.id, true)} />}
      {cara.length > 0 && <ol>{cara.map((c) => <li key={c}>{c}</li>)}</ol>}
      {l && item.lv !== null && (
        <>
          <p className="muted">Tingkat {item.lv + 1} dari {l.tangga.length}. {lanjut ? `Berikutnya: ${lanjut.nama.toLowerCase()}, ${teksTarget(l.id, lanjut)}.` : "Ini tingkat tertinggi."}</p>
          <div className="baris">
            <button className="btn" disabled={item.lv === 0} onClick={() => aksi.geser(date, item.id, -1)}><Minus size={18} aria-hidden />Lebih mudah</button>
            <button className="btn" disabled={!lanjut} onClick={() => aksi.geser(date, item.id, 1)}><Plus size={18} aria-hidden />Lebih sulit</button>
          </div>
        </>
      )}
      {!item.id.startsWith("h_") && item.id !== "istirahat" && <button className="btn" onClick={ubah}><Pencil size={18} aria-hidden />Ubah nama, set, atau jumlah</button>}
    </Dialog>
  );
}

const ALASAN = [{ nama: "Capek", I: BatteryLow }, { nama: "Sakit", I: Thermometer }, { nama: "Sibuk", I: BriefcaseBusiness }, { nama: "Memang mau istirahat", I: Moon }];
function Istirahat({ date, tutup }: { date: string; tutup: () => void }) {
  const { settings: s, logs, aksi, today } = useApp();
  const [alasan, setAlasan] = useState("Capek");
  const tukar = date === today && alasan !== "Sakit" ? bisaTukar(s, logs, date) : null;
  const terpakai = minggu(s, logs, senin(date), today).istirahat;
  const jenis = JENIS[jenisHari(s, logs, date)].nama.toLowerCase();
  const jadi = (d: string | null) => { aksi.istirahat(date, alasan, d); tutup(); };
  return (
    <Dialog judul="Istirahat seharian" tutup={tutup}>
      <p>Hari ini tetap dihitung sebagai progress dan rentetanmu tidak putus.</p>
      <div className="chips" role="group" aria-label="Alasan">
        {ALASAN.map(({ nama, I }) => <button key={nama} aria-pressed={alasan === nama} onClick={() => setAlasan(nama)}><I size={16} aria-hidden style={{ verticalAlign: -3, marginRight: 6 }} />{nama}</button>)}
      </div>
      {alasan === "Sakit" && <p className="pesan"><Thermometer size={20} aria-hidden />Tunggu sampai benar-benar pulih. Kalau demam tinggi, sesak, atau nyeri dada, hubungi dokter.</p>}
      {terpakai >= 3 && <p className="pesan"><Info size={20} aria-hidden />Sudah {terpakai} hari istirahat minggu ini. Hari ini tidak memutus rentetan, tapi juga tidak menambahnya.</p>}
      <button className="btn utama" onClick={() => jadi(null)}><Moon size={18} aria-hidden />Istirahat, lewati {jenis}</button>
      {tukar && <button className="btn" onClick={() => jadi(tukar)}><CalendarClock size={18} aria-hidden />Istirahat, pindahkan latihan ke {HARI[dow(tukar)]}</button>}
    </Dialog>
  );
}
