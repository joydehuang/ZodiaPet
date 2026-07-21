import type { Metadata } from "next";
import "./globals.css";
import "./reveal.css";
import "./brand-theme.css";
import "./payment-hidden.css";
import "./pet-card-fix.css";
import { RoutePreloader } from "@/components/RoutePreloader";
import { LegalFooter } from "@/components/LegalFooter";

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title: {
    default: "ZodiaPet — Your Magical Companion",
    template: "%s | ZodiaPet",
  },
  description:
    "Discover the one-of-a-kind fantasy companion written in your birthday and cosmic energy.",
  icons: { icon: "/pets/aria/aria-avatar.png" },
  openGraph: {
    title: "ZodiaPet — Your Magical Companion",
    description:
      "Discover the one-of-a-kind fantasy companion written in your stars.",
    type: "website",
    siteName: "ZodiaPet",
    images: [
      {
        url: "/pets/aria/aria-hero.png",
        width: 1024,
        height: 1024,
        alt: "Aria, the ZodiaPet celestial dragon",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ZodiaPet — Your Magical Companion",
    description:
      "Discover the one-of-a-kind fantasy companion written in your stars.",
    images: ["/pets/aria/aria-hero.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="brand-theme font-sans antialiased">
        <RoutePreloader />
        {children}
        <LegalFooter />
      </body>
    </html>
  );
}
