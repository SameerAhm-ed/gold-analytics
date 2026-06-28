import type { MetadataRoute } from "next";
import { config, headline } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${config.appName} — ${headline}`,
    short_name: config.appName,
    description: `Live ${config.assetName.toLowerCase()} price, macro cockpit (dollar & real yields), risk desk and event radar for ${config.assetName.toLowerCase()} traders.`,
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#07070a",
    theme_color: "#07070a",
    categories: ["finance", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
