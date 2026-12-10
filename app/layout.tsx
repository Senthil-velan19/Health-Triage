import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#0e8a7d",
};

export const metadata: Metadata = {
  title: "EdgeTriage — Offline Medical Triage",
  description:
    "Analyze chest X-rays locally and send only a small, secure summary — built for rural clinics with limited connectivity.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "EdgeTriage",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-[#eef4fa] text-[#0f2238] dark:bg-[#07131f] dark:text-slate-100 selection:bg-teal-500/20">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
