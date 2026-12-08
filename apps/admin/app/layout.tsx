import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import NoScriptError from "@/app/no-script";
import { cn } from "@/lib/utils";
import { SongThemeProvider } from "@/providers/SongThemeProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { gambarino, inter, jpNotoSans, jpNotoSerif } from "@/styles/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "ado.fan - A Fan Tribute to Ado",
    template: "%s - ado.fan",
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon/favicon.ico" },
      { url: "/favicon/favicon-16x16.png", sizes: "16x16" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32" },
    ],
    apple: [{ url: "/favicon/apple-touch-icon.png", sizes: "180x180" }],
    other: [
      { url: "/favicon/android-chrome-192x192.png", sizes: "192x192" },
      { url: "/favicon/android-chrome-512x512.png", sizes: "512x512" },
    ],
  },
  manifest: "/favicon/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
};

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale?: string }>;
}) {
  const { locale } = await params;

  return (
    <html
      lang={locale ?? "en"}
      suppressHydrationWarning
      className={cn(
        inter.variable,
        gambarino.variable,
        jpNotoSans.variable,
        jpNotoSerif.variable,
      )}
    >
      <head>
        <link rel="preconnect" href="https://r2.ado.fan" crossOrigin="anonymous" />
      </head>

      <body className="min-h-dvh font-sans">
        <noscript>
          <style>{`body > :not(noscript) { display: none; }`}</style>
          <NoScriptError />
        </noscript>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <SongThemeProvider>{children}</SongThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
