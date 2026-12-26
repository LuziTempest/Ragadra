"use client";
import { CircleCheck, Download, Share } from "lucide-react";
import { useEffect, useState } from "react";
import { Bagian } from "./bagian";

interface AjakanPasang extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
let ajakan: AjakanPasang | null = null;
const kabari = () => window.dispatchEvent(new Event("ragadra-pasang"));

/** Mendaftarkan mode luring dan menangkap ajakan pasang, yang muncul sebelum halaman Atur dibuka. */
export function DaftarLuring() {
  useEffect(() => {
    const tangkap = (e: Event) => { e.preventDefault(); ajakan = e as AjakanPasang; kabari(); };
    const selesai = () => { ajakan = null; kabari(); };
    window.addEventListener("beforeinstallprompt", tangkap);
    window.addEventListener("appinstalled", selesai);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const lama = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((r) => { if (lama && navigator.onLine) r.active?.postMessage("segarkan"); }).catch(() => {});
    } else if (process.env.NODE_ENV !== "production") {
      // Saat pengembangan, sisa mode luring bisa menampilkan versi lama.
      navigator.serviceWorker?.getRegistrations().then((a) => a.forEach((x) => void x.unregister())).catch(() => {});
    }
    return () => { window.removeEventListener("beforeinstallprompt", tangkap); window.removeEventListener("appinstalled", selesai); };
  }, []);
  return null;
}

export function PasangAplikasi() {
  const [k, setK] = useState<"terpasang" | "siap" | "ios" | "manual">("manual");
  useEffect(() => {
    const cek = () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      setK(matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone ? "terpasang" : ajakan ? "siap" : ios ? "ios" : "manual");
    };
    cek();
    window.addEventListener("ragadra-pasang", cek);
    return () => window.removeEventListener("ragadra-pasang", cek);
  }, []);
  return (
    <Bagian judul="Pasang di HP" ikon="perisai" urut={5}>
      {k === "terpasang" ? <p className="pesan"><CircleCheck size={20} aria-hidden />Sudah terpasang. Bisa dibuka dan dicentang tanpa internet.</p> : (
        <>
          <p className="muted">Ikonnya masuk ke layar utama, dan bisa dipakai tanpa internet.</p>
          {k === "siap" && <button className="btn utama" onClick={async () => { const a = ajakan; if (!a) return; await a.prompt(); await a.userChoice; ajakan = null; kabari(); }}><Download size={18} aria-hidden />Pasang Ragadra</button>}
          {k === "ios" && <p className="pesan"><Share size={20} aria-hidden />Di Safari, ketuk tombol Bagikan, lalu Tambahkan ke Layar Utama.</p>}
          {k === "manual" && <p className="pesan"><Download size={20} aria-hidden />Buka alamat ini di Chrome HP-mu, ketuk menu titik tiga, lalu Tambahkan ke layar utama. Di iPhone, pakai Safari dan tombol Bagikan.</p>}
        </>
      )}
    </Bagian>
  );
}
