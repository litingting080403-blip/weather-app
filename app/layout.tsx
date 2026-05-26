import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Weather Dashboard - Tingting Li",
  description: "Real-time weather dashboard with city search and 5-day forecast",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable}`}>
      <body className="font-[family-name:var(--font-geist-sans)] antialiased">{children}</body>
    </html>
  );
}
