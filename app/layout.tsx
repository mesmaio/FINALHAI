import type { Metadata, Viewport } from "next";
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

export const viewport: Viewport = { themeColor: "#0a1230" };

/* Look: "dark" (dark blue at the top, lighter blue by the footer), "mix" (light first screen, then light and dark
   sections) or "light". Change "mix" at the end to set the default. It runs before the first paint. */
const THEME_SCRIPT = `(() => {
  const asked = new URLSearchParams(location.search).get("theme");
  let t = asked;
  try { asked ? localStorage.setItem("taksh-colours", asked) : (t = localStorage.getItem("taksh-colours")); } catch {}
  document.documentElement.dataset.theme = ["mix", "dark", "light"].includes(t) ? t : "mix";
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="mix" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/assets/fonts/plus-jakarta-sans.woff2" as="font" type="font/woff2" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <PageWipe />
      </body>
    </html>
  );
}
