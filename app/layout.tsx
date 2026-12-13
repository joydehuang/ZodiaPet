import type { Metadata } from "next";
import "./globals.css";
import "./reveal.css";
import "./brand-theme.css";
import "./payment-hidden.css";
import "./pet-card-fix.css";
import { RoutePreloader } from "@/components/RoutePreloader";
import { LegalFooter } from "@/components/LegalFooter";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://zodiapet.com"),
  title: {
    default: "ZodiaPet — Free AI Fantasy Companion from Your Birthday",
    template: "%s | ZodiaPet",
  },
  description:
    "Create a free AI fantasy companion from your birthday, zodiac sign, Chinese zodiac, and personality. Generate shareable AI memory photos and videos with ZodiaPet.",
  icons: { icon: "/pets/aria/aria-avatar.png" },
  openGraph: {
    title: "ZodiaPet — Free AI Fantasy Companion from Your Birthday",
    description:
      "Create a free AI fantasy companion from your birthday, zodiac sign, Chinese zodiac, and personality. Generate shareable AI memory photos and videos.",
    type: "website",
    siteName: "ZodiaPet",
    images: [
      {
        url: "/pets/aria/aria-hero.png",
        width: 1024,
        height: 1024,
        alt: "ZodiaPet — Aria, the celestial dragon mascot",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ZodiaPet — Free AI Fantasy Companion from Your Birthday",
    description:
      "Create a free AI fantasy companion from your birthday, zodiac sign, Chinese zodiac, and personality. Generate shareable AI memory photos and videos.",
    images: ["/pets/aria/aria-hero.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          defer
          src="https://www.pvuv.ai/f.js"
          data-site="3mRz4fwg"
          data-api="https://in.pvuv.ai"
        />
      </head>
      <body className="brand-theme font-sans antialiased">
        <RoutePreloader />
        {children}
        <LegalFooter />
      </body>
    </html>
  );
}
