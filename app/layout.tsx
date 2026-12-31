import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Guide } from "@/components/Guide";
import { PageWipe } from "@/components/PageWipe";
import { share, SITE_URL } from "@/lib/metadata";
import "./globals.css";

const DESCRIPTION =
  "TAKSH ’27 is the flagship E-Summit of Newton School of Technology, Pune. Home of Karobaar: The CEO Challenge, a national startup pitch competition. Friday, 29 January 2027.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TAKSH ’27 | E-Summit at Newton School of Technology, Pune",
    template: "%s | TAKSH ’27",
  },
  description: DESCRIPTION,
  icons: { icon: { url: "/assets/logos/favicon.svg", type: "image/svg+xml" } },
  openGraph: share(
    "TAKSH ’27 | Apogee of Ambition",
    "The flagship E-Summit of Newton School of Technology, Pune. Friday, 29 January 2027."
  ),
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0e2a63" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The admin panel's stylesheet reads data-theme. The website itself takes its colours from the hour.
    <html lang="en" data-theme="mix" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/assets/fonts/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/assets/fonts/taksh-pixel-bold.woff2" as="font" type="font/woff2" crossOrigin="" />
        {/* The clock must run before the first paint, or the page would flash in the wrong colours. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/time.js" />
      </head>
      <body>
        {children}
        <Suspense>
          <Guide />
        </Suspense>
        <PageWipe />
      </body>
    </html>
  );
}
