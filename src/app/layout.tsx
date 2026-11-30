import type { Metadata } from "next";
import { Onest, Source_Sans_3 } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { CookieConsent } from "@/components/CookieConsent";
import { JsonLd } from "@/components/JsonLd";
import { MetaPageViewTracker } from "@/components/MetaPageViewTracker";
import { UtmCapture } from "@/components/UtmCapture";
import {
  organizationJsonLd,
  rootMetadata,
  websiteJsonLd,
} from "@/lib/seo";
import {
  getMarketingSettings,
  hasActiveMarketingScripts,
} from "@/lib/shop-settings";
import "./globals.css";

/** Onest — съвременен display с пълна кирилица (вкл. българска) */
const display = Onest({
  variable: "--font-display",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["500", "600", "700"],
});

/** Source Sans 3 — четим UI/body шрифт с отлична кирилица */
const body = Source_Sans_3({
  variable: "--font-body",
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = rootMetadata();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const marketingEnabled = hasActiveMarketingScripts();
  const gaId = getMarketingSettings().gaMeasurementId.trim();

  return (
    <html lang="bg">
      <head>
        {/* llmstxt.org v2 — helps ChatGPT / AI agents find the site map */}
        <link rel="describedby" href="/llms.txt" />
      </head>
      <body
        className={`${display.variable} ${body.variable} antialiased`}
        data-ga-id={gaId || undefined}
      >
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        {children}
        <Analytics />
        <UtmCapture />
        <MetaPageViewTracker />
        <CookieConsent enabled={marketingEnabled} />
      </body>
    </html>
  );
}
