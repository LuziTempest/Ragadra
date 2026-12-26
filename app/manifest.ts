import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Ragadra", short_name: "Ragadra", description: "Latihan harian sebagai quest.",
    start_url: "/", scope: "/", display: "standalone", orientation: "any", lang: "id",
    background_color: "#1a0f0a", theme_color: "#1a0f0a",
    icons: [
      { src: "/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon-penuh-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Dasbor", url: "/progres" },
      { name: "Hadiah", url: "/hadiah" },
    ],
  };
}
