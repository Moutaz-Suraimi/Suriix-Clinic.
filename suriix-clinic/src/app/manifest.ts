import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Suriix Clinic",
    short_name: "Suriix Clinic",
    description: "Multi-clinic medical SaaS workspace by Suriix.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#7c5cfc",
    orientation: "any",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
