import type { MetadataRoute } from "next";

/**
 * The web app manifest (served at /manifest.webmanifest). With it, Livoform
 * can be added to a phone's Home Screen and opens as its own app at /app.
 * On iPhone and iPad, web push only works from a Home Screen app, so this
 * (with the appleWebApp metadata in layout.tsx) is what lets notifications
 * (public/push-sw.js, src/lib/push.ts) reach an iPhone.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Livoform",
    short_name: "Livoform",
    description: "Build forms, publish them at your own link, and read the answers in one place.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#f7fbff",
    theme_color: "#1a5b95",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
