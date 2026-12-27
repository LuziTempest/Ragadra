"use client";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** Kotak centang quest: segel lilin dicap ke atas kotaknya. */
export function Bulat({ on }: { on: boolean }) {
  return (
    <span className="bulat" aria-hidden="true">
      <AnimatePresence initial={false}>{on && <motion.i initial={{ scale: 1.9, rotate: -24, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: "spring", stiffness: 520, damping: 24 }} />}</AnimatePresence>
    </span>
  );
}

export function Dialog({ judul, tutup, children }: { judul: string; tutup: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={judul} onCancel={(e) => { e.preventDefault(); tutup(); }} onClick={(e) => e.target === ref.current && tutup()}>
      <div className="dlg">
        <header><h2>{judul}</h2><button className="ikon" onClick={tutup} aria-label="Tutup"><X size={22} aria-hidden /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Saklar({ on, ubah, judul, ket }: { on: boolean; ubah: (v: boolean) => void; judul: string; ket: string }) {
  return (
    <button type="button" className="saklar" role="switch" aria-checked={on} onClick={() => ubah(!on)}>
      <span><b>{judul}</b><small>{ket}</small></span><i aria-hidden />
    </button>
  );
}

const WARNA = ["#f2c14e", "#ca8a04", "#f5e6d3", "#9a6bd6", "#991b1b"];
/** Kepingan emas saat quest tuntas. Tidak tampil bila pengguna meminta gerakan dikurangi. */
export function Kertas({ tampil }: { tampil: number }) {
  const diam = useReducedMotionConfig();
  return (
    <AnimatePresence>
      {tampil > 0 && !diam && (
        <div className="kertas" key={tampil} aria-hidden>
          {Array.from({ length: 44 }, (_, i) => {
            const a = (i * 137.5) % 100;
            return (
              <motion.i key={i} style={{ left: `${a}%`, top: 0, background: WARNA[i % WARNA.length] }}
                initial={{ y: -40, rotate: i * 40, opacity: 1 }}
                animate={{ y: "105vh", x: ((i % 7) - 3) * 26, rotate: i * 40 + 540, opacity: [1, 1, 0] }}
                transition={{ duration: 1.7 + (i % 5) * 0.28, delay: (i % 9) * 0.05, ease: [0.3, 0.2, 0.7, 1] }} />
            );
          })}
        </div>
      )}
    </AnimatePresence>
  );
}
