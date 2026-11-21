import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LankaMarket",
    short_name: "LankaMarket",
    description: "Buy and sell with people across Sri Lanka.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7f6",
    theme_color: "#1d6b4e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
