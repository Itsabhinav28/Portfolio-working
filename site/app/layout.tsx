import type { Metadata, Viewport } from "next";
import { Funnel_Display, JetBrains_Mono } from "next/font/google";
import { profile } from "@/content/site";
import "./globals.css";

const display = Funnel_Display({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--font-display", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

const description = `${profile.fullName}: software engineer. ${profile.lede}`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://abhinavmishra.vercel.app"),
  title: `${profile.fullName} · Software Engineer`,
  description,
  openGraph: { title: `${profile.fullName} · Software Engineer`, description, type: "website" },
};

export const viewport: Viewport = { themeColor: "#04050d", colorScheme: "dark" };

/* Runs before paint: people who ask for reduced motion get the plain page with no intro curtain. */
const reducedMotionFlag = `if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('rm')`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: reducedMotionFlag }} />
        <noscript>
          <style>{`main,.nav,.guide{visibility:visible!important}#pre,.cur,.ring{display:none}.story .w{opacity:1}`}</style>
        </noscript>
      </head>
      <body>{children}</body>
    </html>
  );
}
