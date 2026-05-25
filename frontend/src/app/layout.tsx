import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { APP_NAME, LOGO_MARK_SRC } from "@/lib/brand";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `${APP_NAME} — Where presence replaces swiping`,
  description:
    "Premium video-first dating. Curated introductions, themed salons, and emotionally intelligent matching.",
  openGraph: {
    title: APP_NAME,
    description: "Premium video-first connection on VideoMatch",
    images: ["/media/og-image.jpg"],
  },
  icons: {
    icon: LOGO_MARK_SRC,
    apple: LOGO_MARK_SRC,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">{children}</body>
    </html>
  );
}
