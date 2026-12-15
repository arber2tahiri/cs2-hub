import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} — ${SITE.tagline}`,
    short_name: SITE.shortName,
    description: SITE.description,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: SITE.themeColor,
    theme_color: SITE.themeColor,
    lang: "en",
    dir: "ltr",
    categories: ["sports", "news", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-384.png", sizes: "384x384", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Live matches", url: "/matches?status=live", description: "Matches in progress" },
      { name: "Rankings", url: "/rankings", description: "Valve world rankings" },
      { name: "Calendar", url: "/calendar", description: "Fixtures by month" },
      { name: "News", url: "/news", description: "Latest Counter-Strike headlines" },
    ],
  };
}
