import type { Metadata } from "next";
import "./globals.css";
import "./reveal.css";
import "./brand-theme.css";
import "./payment-hidden.css";
import "./pet-card-fix.css";
import { RoutePreloader } from "@/components/RoutePreloader";

export const metadata: Metadata = {
  title: "ZodiaPet — Your Magical Companion",
  description:
    "Discover the one-of-a-kind fantasy companion written in your birthday and cosmic energy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="brand-theme font-sans antialiased">
        <RoutePreloader />
        {children}
      </body>
    </html>
  );
}
