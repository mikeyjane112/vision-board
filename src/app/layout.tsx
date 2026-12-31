import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito_Sans, Caveat, Special_Elite } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-serif", style: ["normal", "italic"] });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-sans" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand" });
const elite = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-type" });
export const metadata: Metadata = {
  title: { default: "Vision Board — Pin the life you're becoming", template: "%s · Vision Board" },
  description: "A warm, mobile-first vision board: pin wishes, photos, goals and stickers, then share your year with the world.",
  manifest: "/manifest.webmanifest",
  openGraph: { title: "Vision Board — Pin the life you're becoming", description: "Pin wishes, photos and goals. Share your year.", type: "website" },
  twitter: { card: "summary_large_image", title: "Vision Board", description: "Pin the life you're becoming." },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Vision Board" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#fbf3e2" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={`${fraunces.variable} ${nunito.variable} ${caveat.variable} ${elite.variable}`}>
    <body><AppShell>{children}</AppShell></body></html>);
}
