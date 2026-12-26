import type { Metadata, Viewport } from "next";
import "@fontsource-variable/cinzel";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/500.css";
import "@fontsource/spectral/600.css";
import "@fontsource/spectral/700.css";
import "./globals.css";
import { SKRIP_AWAL } from "@/lib/tampilan-awal";
import { Kerangka } from "@/components/kerangka";

export const metadata: Metadata = {
  title: "Hidup Sehat",
  description: "Latihan harian sebagai quest: kumpulkan XP, kalahkan monster, tukar emas dengan hadiah.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Hidup Sehat", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1a0f0a" };


export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SKRIP_AWAL }} /></head>
      <body><Kerangka>{children}</Kerangka></body>
    </html>
  );
}
