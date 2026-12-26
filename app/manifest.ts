import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hidup Sehat", short_name: "Hidup Sehat", start_url: "/", display: "standalone", lang: "id",
    background_color: "#1a0f0a", theme_color: "#1a0f0a",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  };
}
