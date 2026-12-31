import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito_Sans, Caveat, Special_Elite } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-serif", style: ["normal", "italic"] });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-sans" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand" });
const elite = Special_Elite({ subsets: ["latin"], weight: "400", variable: "--font-type" });
export const metadata: Metadata = {
  title: { default: "Vision Board — jo chahiye, chipka do", template: "%s · Vision Board" },
  description: "Ek scrapbook tumhare saal ke liye: wishes, photos aur chhote goals chipkao. Sab kuch sirf tumhare phone mein, koi account nahi.",
  manifest: "/manifest.webmanifest",
  openGraph: { title: "Vision Board — jo chahiye, chipka do", description: "Wishes, photos aur chhote goals — ek scrapbook mein. Sirf tumhare phone par.", type: "website" },
  twitter: { card: "summary_large_image", title: "Vision Board", description: "Jo chahiye, chipka do." },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Vision Board" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#fbf3e2" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={`${fraunces.variable} ${nunito.variable} ${caveat.variable} ${elite.variable}`}>
    <body><AppShell>{children}</AppShell></body></html>);
}
