import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import localFont from "next/font/local";
import { Shell } from "@/components/Shell";
import { getAsOf, getCafes } from "@/lib/cafes";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const sofiaSans = Sofia_Sans({ variable: "--font-sofia-sans", subsets: ["latin"] });
const sofiaCondensed = Sofia_Sans_Extra_Condensed({ variable: "--font-sofia-condensed", subsets: ["latin"] });

// Sofia Sans has no peso sign. These hold only that sign, drawn from Sofia's own P (SIL Open Font License 1.1).
const pesoText = localFont({
  src: "./fonts/peso-text.woff2",
  variable: "--font-peso-text",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B1" }],
});
const pesoNum = localFont({
  src: "./fonts/peso-num.woff2",
  variable: "--font-peso-num",
  weight: "100 900",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B1" }],
});
const fonts = [sofiaSans, sofiaCondensed, pesoText, pesoNum].map((font) => font.variable).join(" ");

const title = "Brewscout: cafés in Cavite by price, hours and Wi-Fi";
const description =
  "Find a café in Cavite, Philippines by what a latte costs, whether it is open now, and whether you can work there.";

export const metadata: Metadata = {
  title: { default: title, template: "%s · Brewscout" },
  description,
  manifest: "/manifest.webmanifest",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    type: "website",
    locale: "en_PH",
    url: SITE_URL,
    siteName: "Brewscout",
    title,
    description,
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Brewscout" }],
  },
  twitter: { card: "summary", title, description, images: ["/icon-512.png"] },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Brewscout" },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [cafes, asOf] = await Promise.all([getCafes(), getAsOf()]);
  return (
    <html lang="en" className={`${fonts} antialiased`}>
      <body>
        <Shell cafes={cafes} asOf={asOf}>
          {children}
        </Shell>
      </body>
    </html>
  );
}
