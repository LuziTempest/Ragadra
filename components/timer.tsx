"use client";
import { Pause, Play, SkipForward } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Segmen } from "@/lib/engine";

const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

/** Timer berbasis jam sistem, jadi tetap tepat walau tab sempat di latar belakang. */
export function Timer({ segmen, selesai, otomatis, onKerja, tamat = "Selesai, sudah dicentang" }: { segmen: Segmen[]; selesai: () => void; otomatis?: boolean; onKerja?: (kerja: boolean, jalan: boolean) => void; tamat?: string }) {
  const [i, setI] = useState(0);
  const [sisa, setSisa] = useState(segmen[0].dtk * 1000);
  const [jalan, setJalan] = useState(!!otomatis);
  const [habis, setHabis] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const bunyi = useRef(0);

  const bip = useCallback((f: number, lama = 0.15) => {
    const a = audio.current;
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.25, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + lama);
    o.connect(g).connect(a.destination);
    o.start(); o.stop(a.currentTime + lama);
  }, []);

  // Timer yang mulai sendiri selalu muncul setelah tombol ditekan, jadi suara diizinkan.
  useEffect(() => { if (otomatis) { audio.current ??= new AudioContext(); void audio.current.resume(); } }, [otomatis]);
  const kabari = useRef(onKerja);
  useEffect(() => { kabari.current = onKerja; });
  useEffect(() => { kabari.current?.(segmen[i].kerja, jalan); }, [segmen, i, jalan]);

  useEffect(() => {
    if (!jalan) return;
    let idx = i, akhir = Date.now() + sisa;
    const t = setInterval(() => {
      let s = akhir - Date.now();
      while (s <= 0) {
        idx++;
        if (idx >= segmen.length) {
          clearInterval(t); setSisa(0); setJalan(false); setHabis(true);
          bip(880, 0.7); navigator.vibrate?.([200, 100, 200]); selesai();
          return;
        }
        akhir += segmen[idx].dtk * 1000;
        s = akhir - Date.now();
        setI(idx); bunyi.current = 0;
        bip(segmen[idx].kerja ? 880 : 520, 0.4); navigator.vibrate?.(200);
      }
      const d = Math.ceil(s / 1000);
      if (d <= 3 && bunyi.current !== d) { bunyi.current = d; bip(660); }
      setSisa(s);
    }, 100);
    return () => clearInterval(t);
    // i dan sisa hanya dibaca saat timer mulai berjalan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jalan, segmen, bip]);

  useEffect(() => {
    if (!jalan) return;
    let kunci: WakeLockSentinel | null = null, batal = false;
    navigator.wakeLock?.request("screen").then((k) => { if (batal) void k.release(); else kunci = k; }).catch(() => {});
    return () => { batal = true; void kunci?.release().catch(() => {}); };
  }, [jalan]);
  useEffect(() => () => { void audio.current?.close(); audio.current = null; }, []);

  const s = segmen[i];
  const lewati = () => {
    if (i + 1 >= segmen.length) return;
    const tadi = jalan;
    setJalan(false); setI(i + 1); setSisa(segmen[i + 1].dtk * 1000);
    if (tadi) setTimeout(() => setJalan(true), 0);
  };
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div className={`jam ${!s.kerja && !habis ? "jeda" : ""}`} role="timer" aria-label={habis ? "Selesai" : s.nama}>
        <span aria-live="polite">{habis ? tamat : s.nama}</span>
        <strong>{mmss(Math.ceil(sisa / 1000))}</strong>
        <div className="bar"><i style={{ transform: `scaleX(${habis ? 1 : 1 - sisa / (s.dtk * 1000)})` }} /></div>
        <span style={{ fontSize: ".95rem" }}>{habis ? "Kerja bagus." : segmen[i + 1] ? `Lalu: ${segmen[i + 1].nama}, ${mmss(segmen[i + 1].dtk)}` : otomatis ? "Tarik napas, lalu lanjut" : "Bagian terakhir"}</span>
      </div>
      {!habis && (
        <div className="baris">
          <button className={otomatis ? "btn" : "btn utama"} onClick={() => { audio.current ??= new AudioContext(); void audio.current.resume(); setJalan(!jalan); }}>
            {jalan ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}{jalan ? "Jeda" : i || sisa < s.dtk * 1000 ? "Lanjutkan" : "Mulai timer"}
          </button>
          {segmen.length > 1 && <button className="btn" onClick={lewati} disabled={i + 1 >= segmen.length}><SkipForward size={18} aria-hidden />Lewati</button>}
        </div>
      )}
    </div>
  );
}
