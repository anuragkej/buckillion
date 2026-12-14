import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Outfit, Press_Start_2P } from "next/font/google";
import "./globals.css";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
});

const body = Outfit({
  subsets: ["latin"],
  variable: "--font-body",
});

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Buckillion",
  description:
    "The daily Ohio State descent. Seven prompts, 25 seconds each. Rarer answers sink deeper.",
  openGraph: {
    title: "Buckillion",
    description: "A fan-made daily dive into Ohio State. Rarer answers sink deeper.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Buckillion",
    description: "A fan-made daily dive into Ohio State. Rarer answers sink deeper.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#8ecaf0",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
