import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Suriix Clinic | نظام إدارة العيادات",
    short_name: "Suriix Clinic",
    description:
      "منصة سوريكس كلينك لإدارة العيادات والمرضى والمواعيد والملفات الطبية. Suriix Clinic is a clinic management platform by Suriix.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#3A015E",
    orientation: "any",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/suriix-clinic-app-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
