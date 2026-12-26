"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { addDays, buatHari, buatItem, hari, isTambahan, iso, itemLatihan, itemTambahan, jenisHari, persen, senin, tingkat } from "./engine";
import { petualang, type Petualang } from "./rpg";
import { bersihLog, bersihSettings } from "./periksa";
import type { Item, Jenis, Log, Logs, Settings } from "./types";

type Koneksi = { mode: "memuat" | "lokal" | "kunci" | "sheets"; masalah?: string };
export type SyncState = { status: "diam" | "jalan" | "gagal"; error?: string; terakhir?: number; usang?: boolean };
interface Simpanan { settings: Settings | null; logs: Logs; tunggu: Record<string, number>; tungguSettings: boolean; pernahSync: boolean; /** Sidik riwayat per bulan dari spreadsheet, supaya bulan yang tidak berubah tidak dikirim ulang. */ sidik?: Record<string, string> }

/** Setiap akun punya simpanan sendiri di perangkat, supaya data tidak tercampur saat HP dipakai bergantian. */
const kunciData = (id: string) => (id === "pemilik" ? "hidup-sehat-v1" : `hidup-sehat-v1:${id}`);
const KUNCI_AKUN = "ragadra-akun";
export interface Akun { id: string; nama: string; email: string }
const PEMILIK: Akun = { id: "pemilik", nama: "", email: "" };
function akunTerakhir(): Akun {
  try { const a = JSON.parse(localStorage.getItem(KUNCI_AKUN) ?? "null"); return typeof a?.id === "string" ? a : PEMILIK; } catch { return PEMILIK; }
}
const MAKS_KIRIM = 400;
const kosong: Simpanan = { settings: null, logs: {}, tunggu: {}, tungguSettings: false, pernahSync: false };

function baca(id: string): Simpanan {
  try {
    const j = JSON.parse(localStorage.getItem(kunciData(id)) ?? "null");
    if (!j) return kosong;
    const logs: Logs = {};
    for (const v of Object.values(j.logs ?? {})) {
      const l = bersihLog(v);
      if (l) logs[l.date] = { ...l, before: (v as Log).before };
    }
    return { settings: bersihSettings(j.settings), logs, tunggu: j.tunggu ?? {}, tungguSettings: !!j.tungguSettings, pernahSync: !!j.pernahSync, sidik: j.sidik };
  } catch { return kosong; }
}

function useIsi() {
  const [data, setData] = useState<Simpanan>(kosong);
  const [siap, setSiap] = useState(false);
  const [today, setToday] = useState("");
  const [koneksi, setKoneksi] = useState<Koneksi>({ mode: "memuat" });
  const [sync, setSync] = useState<SyncState>({ status: "diam" });
  const [akun, setAkun] = useState<Akun>(PEMILIK);
  const ref = useRef(data);
  const refAkun = useRef(akun);
  const jalan = useRef(false);
  const lagi = useRef(false);
  /** Waktu tindakan terakhir pengguna, supaya kabar hadiah tidak muncul karena sinkron. */
  const sentuh = useRef(0);

  const ubah = useCallback((f: (d: Simpanan) => Simpanan) => {
    const n = f(ref.current);
    if (n === ref.current) return; // tidak ada yang berubah: jangan gambar ulang atau simpan ulang
    ref.current = n;
    setData(n);
    try { localStorage.setItem(kunciData(refAkun.current.id), JSON.stringify(n)); } catch { /* penyimpanan penuh atau diblokir */ }
  }, []);

  /** Berpindah ke simpanan akun lain. */
  const pakaiAkun = useCallback((a: Akun) => {
    const beda = refAkun.current.id !== a.id;
    refAkun.current = a;
    setAkun(a);
    try { localStorage.setItem(KUNCI_AKUN, JSON.stringify(a)); } catch { /* diabaikan */ }
    if (beda) { ref.current = baca(a.id); setData(ref.current); }
  }, []);

  const cekKoneksi = useCallback(async () => {
    try {
      const j = await fetch("/api/status", { cache: "no-store", signal: AbortSignal.timeout(10_000) }).then((r) => r.json());
      if (j.sheets && j.masuk && j.akun) pakaiAkun(j.akun);
      setKoneksi(j.sheets ? { mode: j.masuk ? "sheets" : "kunci" } : { mode: "lokal", masalah: j.masalah });
    } catch {
      // Tanpa internet: pakai data di perangkat, coba lagi nanti.
      setKoneksi(ref.current.pernahSync ? { mode: "sheets" } : { mode: "lokal" });
    }
  }, [pakaiAkun]);

  useEffect(() => {
    refAkun.current = akunTerakhir();
    setAkun(refAkun.current);
    ref.current = baca(refAkun.current.id);
    setData(ref.current);
    setToday(iso(new Date()));
    // Sudah pernah tersambung: langsung pakai data di perangkat. Status dan sinkron menyusul.
    if (ref.current.pernahSync) { setKoneksi({ mode: "sheets" }); setSiap(true); }
    cekKoneksi().finally(() => setSiap(true));
  }, [cekKoneksi]);

  const sinkron = useCallback(async () => {
    if (jalan.current) { lagi.current = true; return; }
    jalan.current = true;
    setSync((s) => ({ ...s, status: "jalan" }));
    // Sambungan pertama mengirim semua riwayat yang sudah ada di perangkat.
    if (!ref.current.pernahSync) ubah((c) => ({ ...c, tunggu: { ...Object.fromEntries(Object.keys(c.logs).map((k) => [k, 1])), ...c.tunggu } }));
    const d = ref.current, now = iso(new Date()), milik = refAkun.current.id;
    // Dikirim bertahap supaya riwayat bertahun-tahun tidak melewati batas server.
    const antre = Object.keys(d.tunggu), kirim = antre.slice(0, MAKS_KIRIM);
    const versi = { ...d.tunggu };
    const s = d.settings;
    const kirimS = !!s && (d.tungguSettings || !d.pernahSync);
    try {
      const r = await fetch("/api/sync", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(65_000),
        body: JSON.stringify({
          akun: milik, sidik: d.sidik ?? {},
          days: kirim.map((k) => d.logs[k]).filter(Boolean),
          settings: kirimS ? s : null,
          rpg: s ? (({ level, gelar, xp, emas, bos }) => ({ level, gelar, xp, emas, bos: `${bos.monster.nama} (${bos.kalah ? "kalah" : `HP ${bos.hp}/${bos.maks}`})` }))(petualang(s, d.logs, now)) : null,
          plan: s && !d.logs[now] ? buatHari(s, d.logs, now) : null,
          week: s ? Array.from({ length: 7 }, (_, i) => {
            const l = hari(s, d.logs, addDays(senin(now), i));
            return { date: l.date, type: l.type, isi: itemLatihan(l).map((x) => `${x.label} (${x.target})`).join(", ") };
          }) : null,
        }),
      });
      const j = await r.json().catch(() => ({}));
      // Tab lain sudah berganti akun: jangan campur datanya, ikuti akun yang sekarang.
      if (r.status === 409) { await cekKoneksi(); return; }
      if (r.status === 401) { setKoneksi({ mode: "kunci" }); throw new Error("Masuk dulu."); }
      if (!r.ok) throw new Error(j.error ?? "Gagal menyinkronkan.");
      if (refAkun.current.id !== milik) return; // akun berganti di tengah jalan
      ubah((c) => {
        const hari = j.days as Log[];
        const sama = c.pernahSync && !hari.length && !kirim.length && !kirimS && !(j.settings && (!c.settings || j.settings.updatedAt > c.settings.updatedAt));
        if (sama) return c;
        const tunggu = { ...c.tunggu }, logs = { ...c.logs };
        for (const k of kirim) if (tunggu[k] === versi[k]) delete tunggu[k];
        for (const v of hari) if (!(v.date in tunggu)) logs[v.date] = { ...v, before: v.type === logs[v.date]?.type ? logs[v.date]?.before : undefined };
        const sBerubah = c.settings?.updatedAt !== s?.updatedAt;
        const settings = !sBerubah && j.settings && (!c.settings || j.settings.updatedAt >= c.settings.updatedAt) ? j.settings : c.settings;
        return { settings, logs, tunggu, tungguSettings: sBerubah ? c.tungguSettings : false, pernahSync: true, sidik: j.sidik ?? undefined };
      });
      if (antre.length > kirim.length) lagi.current = true;
      setSync({ status: "diam", terakhir: Date.now(), usang: !!j.usang });
    } catch (e) {
      setSync((x) => ({ ...x, status: "gagal", error: e instanceof TypeError || (e as Error).name === "TimeoutError" ? "Tidak ada koneksi. Data tersimpan di perangkat dan dikirim nanti." : (e as Error).message }));
    } finally {
      jalan.current = false;
      if (lagi.current) { lagi.current = false; void sinkron(); }
    }
  }, [ubah, cekKoneksi]);

  // Kirim sesaat setelah berubah; ambil lagi saat aplikasi dibuka kembali dan tiap menit.
  const tanda = JSON.stringify([data.tunggu, data.tungguSettings]);
  useEffect(() => {
    if (koneksi.mode !== "sheets" || (tanda === '[{},false]' && ref.current.pernahSync)) return;
    const t = setTimeout(sinkron, 1200);
    return () => clearTimeout(t);
  }, [tanda, koneksi.mode, sinkron]);
  useEffect(() => {
    if (koneksi.mode === "sheets" && ref.current.pernahSync) void sinkron();
    const f = () => {
      if (document.visibilityState !== "visible") return;
      setToday(iso(new Date()));
      if (koneksi.mode === "sheets") void sinkron();
    };
    // Dibuka tanpa internet: periksa lagi sambungan spreadsheet begitu online.
    const daring = () => { if (koneksi.mode === "lokal") void cekKoneksi(); else f(); };
    document.addEventListener("visibilitychange", f);
    window.addEventListener("online", daring);
    const t = setInterval(f, 60_000);
    return () => { document.removeEventListener("visibilitychange", f); window.removeEventListener("online", daring); clearInterval(t); };
  }, [koneksi.mode, sinkron, cekKoneksi]);

  const simpan = useCallback((l: Log) => {
    const at = Date.now();
    sentuh.current = at;
    ubah((d) => ({ ...d, logs: { ...d.logs, [l.date]: { ...l, updatedAt: at } }, tunggu: { ...d.tunggu, [l.date]: at + Math.random() } }));
  }, [ubah]);
  const atur = useCallback((p: Partial<Settings>) => {
    ubah((d) => (d.settings ? { ...d, settings: { ...d.settings, ...p, updatedAt: Date.now() }, tungguSettings: true } : d));
  }, [ubah]);

  const aksi = useMemo(() => {
    const ambil = (date: string) => hari(ref.current.settings!, ref.current.logs, date);
    return {
      mulai: (s: Settings) => ubah((d) => ({ ...d, settings: s, tungguSettings: true })),
      atur,
      centang: (date: string, id: string, v?: boolean) => {
        const l = ambil(date);
        simpan({ ...l, items: l.items.map((i) => (i.id === id ? { ...i, done: v ?? !i.done } : i)) });
      },
      rasa: (date: string, rasa: Log["rasa"]) => simpan({ ...ambil(date), rasa }),
      catat: (date: string, catatan: string) => simpan({ ...ambil(date), catatan }),
      istirahat: (date: string, alasan: string, tukarDengan: string | null) => {
        const s = ref.current.settings!, l = ambil(date), asal = jenisHari(s, ref.current.logs, date);
        if (tukarDengan) atur({ tukar: { ...s.tukar, [tukarDengan]: asal } });
        const r = buatHari(ref.current.settings!, ref.current.logs, date, "istirahat");
        const lama = new Map(l.items.map((i) => [i.id, i.done]));
        simpan({ ...r, alasan, catatan: l.catatan, before: { type: l.type, items: l.items.filter((i) => !isTambahan(i.id)), rasa: l.rasa }, items: [...r.items.map((i) => ({ ...i, done: i.id === "istirahat" || !!lama.get(i.id) })), ...itemTambahan(l)] });
      },
      batalIstirahat: (date: string) => {
        const s = ref.current.settings!, l = ambil(date);
        // Kembalikan pertukaran di minggu ini kalau harinya belum dijalani.
        const tukar = Object.fromEntries(Object.entries(s.tukar).filter(([d, j]) => !(senin(d) === senin(date) && d > date && j === l.before?.type && !ref.current.logs[d])));
        if (Object.keys(tukar).length !== Object.keys(s.tukar).length) atur({ tukar });
        const semula: Jenis | undefined = l.before?.type;
        const b = l.before ?? buatHari(ref.current.settings!, ref.current.logs, date, semula);
        const biasa = new Map(l.items.map((i) => [i.id, i.done]));
        simpan({ ...l, type: b.type, rasa: b.rasa, alasan: "", before: undefined, items: [...b.items.filter((i) => !isTambahan(i.id)).map((i) => (i.id.startsWith("h_") ? { ...i, done: !!biasa.get(i.id) } : i)), ...itemTambahan(l)] });
      },
      /** Menambah atau mengganti aktivitas di luar to-do. lama = baris yang diganti. */
      aktivitas: (date: string, it: Item, lama?: { date: string; id: string }) => {
        if (lama) { const a = ambil(lama.date); simpan({ ...a, items: a.items.filter((i) => i.id !== lama.id) }); }
        const l = ambil(date);
        simpan({ ...l, items: [...l.items, it] });
      },
      hapusItem: (date: string, id: string) => { const l = ambil(date); simpan({ ...l, items: l.items.filter((i) => i.id !== id) }); },
      gantiItem: (date: string, it: Item) => { const l = ambil(date); simpan({ ...l, items: l.items.map((i) => (i.id === it.id ? it : i)) }); },
      /** Menyimpan daftar satu hari dari editor. Kebiasaan dan aktivitas tambahan tidak tersentuh. */
      susunHari: (date: string, type: Jenis, items: Item[]) => {
        const l = ambil(date), biasa = l.items.filter((i) => i.id.startsWith("h_") || isTambahan(i.id));
        simpan({ ...l, type, items: [...items, ...biasa], ...(type !== l.type ? { rasa: null, alasan: "", before: undefined } : {}) });
      },
      geser: (date: string, id: string, n: number) => {
        const s = ref.current.settings!;
        atur({ geser: { ...s.geser, [id]: (s.geser[id] ?? 0) + n } });
        const l = ref.current.logs[date];
        if (l) {
          const lv = tingkat(ref.current.settings!, ref.current.logs, date);
          simpan({ ...l, items: l.items.map((i) => (i.id === id ? { ...buatItem(ref.current.settings!, lv, id, date), done: i.done } : i)) });
        }
      },
      pulihkan: (j: unknown) => {
        const o = (j ?? {}) as { settings?: unknown; logs?: unknown };
        const settings = bersihSettings(o.settings), logs: Logs = {};
        for (const v of Object.values((o.logs ?? {}) as object)) { const l = bersihLog(v); if (l) logs[l.date] = l; }
        if (!settings) return false;
        const at = Date.now();
        ubah((d) => ({ ...d, settings: { ...settings, updatedAt: at }, logs: { ...d.logs, ...logs }, tungguSettings: true, tunggu: { ...d.tunggu, ...Object.fromEntries(Object.keys(logs).map((k) => [k, at])) } }));
        return true;
      },
      masuk: async (pin: string) => {
        const r = await fetch("/api/masuk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) }).catch(() => null);
        if (!r) return "Tidak ada koneksi.";
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.akun) return (j.error as string) ?? "Gagal masuk.";
        pakaiAkun(j.akun);
        setKoneksi({ mode: "sheets" });
        return null;
      },
      /** Dipanggil setelah PIN baru dicatat; sesinya sudah dipasang oleh server. */
      lanjutkan: (a: Akun) => { pakaiAkun(a); setKoneksi({ mode: "sheets" }); },
      keluar: async () => {
        // Tanpa internet cookie tidak bisa dihapus, jadi jangan berpura-pura sudah keluar.
        const r = await fetch("/api/masuk", { method: "DELETE" }).catch(() => null);
        if (!r?.ok) return "Butuh internet untuk keluar.";
        localStorage.removeItem(kunciData(refAkun.current.id));
        localStorage.removeItem(KUNCI_AKUN);
        sessionStorage.removeItem("ragadra-mulai"); // kembali ke halaman selamat datang
        location.href = "/";
        return null;
      },
    };
  }, [atur, simpan, ubah, pakaiAkun]);

  const rpg = useMemo(() => (data.settings && today ? petualang(data.settings, data.logs, today) : null), [data.settings, data.logs, today]);
  return { ...data, siap, today, koneksi, sync, sinkron, aksi, persen, rpg, sentuh, akun };
}

type Isi = ReturnType<typeof useIsi>;
const Ctx = createContext<Isi | null>(null);
export function Penyedia({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={useIsi()}>{children}</Ctx.Provider>;
}
export const useStore = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore di luar Penyedia");
  return c;
};
/** Dipakai di halaman; gerbang aplikasi menjamin settings sudah ada. */
export const useApp = () => {
  const c = useStore();
  return { ...c, settings: c.settings as Settings, rpg: c.rpg as Petualang };
};
