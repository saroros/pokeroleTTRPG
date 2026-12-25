import type { Metadata } from "next";
import { Inter, Jersey_10 } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { RollProvider } from "./components/RollToast";

// Pixelfont nur für Titel & grosse Zahlen
const pixel = Jersey_10({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-pixel",
});

// Gut lesbare Schrift für Text, Tabellen & Details
const body = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Pokérole TTRPG",
  description: "Team-Builder, Kampf-Tracker und Würfel für unsere Pokérole-Runde",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={`${pixel.variable} ${body.variable}`}>
      <body suppressHydrationWarning>
        <nav className="topnav">
          <Link href="/" className="brand pixel">
            PokéTTRPG
          </Link>
          <div className="topnav-links">
            <Link href="/">
              <span className="nav-icon mobile-only">🏠</span> Trainer
            </Link>
            <Link href="/fight">
              <span className="nav-icon">⚔️</span> Kampf
            </Link>
            <Link href="/shop">
              <span className="nav-icon">🛒</span> Shop
            </Link>
            <Link href="/dm">
              <span className="nav-icon">🎲</span> Spielleitung
            </Link>
          </div>
        </nav>
        <RollProvider>{children}</RollProvider>
      </body>
    </html>
  );
}
