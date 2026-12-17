import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CvakniTO",
    short_name: "CvakniTO",
    description: "Pokladní aplikace s fakturací",
    start_url: "/",
    scope: "/",
    display: "standalone",
    /** Na Androidu skryje víc chrome než standalone; po změně znovu nainstaluj PWA. */
    display_override: ["fullscreen", "standalone"],
    background_color: "#FFFFFF",
    theme_color: "#115E43",
    lang: "cs",
    orientation: "portrait",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
