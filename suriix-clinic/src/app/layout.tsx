import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { AppProviders } from "@/providers/app-providers";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const siteUrl = "https://clinic.suriix.com";
const previewImage = "/opengraph-image";
const logo = "/suriix-clinic-logo.png";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Suriix Clinic | نظام إدارة العيادات",
    template: "%s | Suriix Clinic",
  },
  description:
    "سوريكس كلينك منصة رقمية متكاملة لإدارة العيادات والمراكز الطبية، تشمل المرضى والمواعيد والملفات الطبية والوصفات والفواتير والموظفين والتقارير. Suriix Clinic is an integrated clinic management platform for patients, appointments, medical records, prescriptions, billing, staff, and reports.",
  applicationName: "Suriix Clinic",
  keywords: [
    "Suriix Clinic",
    "سوريكس كلينك",
    "نظام إدارة العيادات",
    "برنامج إدارة العيادات",
    "نظام طبي",
    "Clinic Management System",
    "Medical Practice Management",
    "Clinic Software",
  ],
  creator: "Suriix",
  publisher: "Suriix",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [{ url: "/suriix-clinic-app-icon.svg", type: "image/svg+xml" }],
    shortcut: ["/suriix-clinic-app-icon.svg"],
    apple: [{ url: logo, type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "ar_YE",
    url: siteUrl,
    siteName: "Suriix Clinic",
    title: "Suriix Clinic | نظام إدارة العيادات",
    description:
      "منصة رقمية متكاملة لإدارة العيادات والمراكز الطبية من Suriix. An integrated clinic management platform by Suriix.",
    images: [
      {
        url: previewImage,
        width: 1200,
        height: 630,
        alt: "Suriix Clinic — Clinic Management Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Suriix Clinic | نظام إدارة العيادات",
    description:
      "منصة رقمية متكاملة لإدارة العيادات والمراكز الطبية من Suriix.",
    images: [previewImage],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090d" },
    { media: "(prefers-color-scheme: light)", color: "#f7f7f9" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexArabic.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-canvas text-ink">
        <AppProviders>
          <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </AppProviders>
      </body>
    </html>
  );
}
