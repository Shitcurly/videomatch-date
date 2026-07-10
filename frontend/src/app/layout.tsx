import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { APP_NAME, LOGO_MARK_SRC } from "@/lib/brand";
import { getThemeInitScript } from "@/lib/theme";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  // Applied via CSS variable, so let the browser fetch it when the CSS
  // references it rather than eagerly preloading (which the browser flags as
  // "preloaded but not used" on text-light / client-rendered routes).
  preload: false,
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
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
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${inter.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: getThemeInitScript() }}
        />
      </head>
      <body className="min-h-full font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
