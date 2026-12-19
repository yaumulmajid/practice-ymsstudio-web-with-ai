import type React from "react"
import { Suspense } from "react"
import { Inter, Instrument_Serif } from "next/font/google"
import WhatsAppButton from "@/components/ui/WhatsAppButton"
import Analytics from "@/components/analytics"
import CookieConsent from "@/components/cookie-consent"
import { consentDefaultScript } from "@/lib/consent"
import { LangProvider } from "@/components/lang"
import type { Lang } from "@/lib/i18n"
import { buildStructuredData } from "@/lib/seo"
import { getSite } from "@/lib/content"
import "@/app/globals.css"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
})

const serif = Instrument_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif-display",
  weight: "400",
  style: ["normal", "italic"],
})

/** The <html> document shared by every language's root layout. */
export default async function SiteDocument({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const site = await getSite(lang)
  // GA4 property. A measurement id is public — it ships in the HTML of every page — so it
  // lives here next to the Google Ads id rather than in the server .env. Set
  // GA_MEASUREMENT_ID to point a deployment at a different property (a staging one, say);
  // anything that is not a well-formed id is ignored rather than written into a broken tag.
  const GA4_PROPERTY = "G-V60V3XYG28"
  const envGaId = process.env.GA_MEASUREMENT_ID ?? ""
  const gaId = /^G-[A-Z0-9]+$/.test(envGaId) ? envGaId : GA4_PROPERTY
  const structuredData = buildStructuredData(site)

  return (
    <html lang={lang} className={`${inter.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.webp" />
        <meta name="theme-color" content="#F7F9FB" />
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        {/* Google Consent Mode v2: must run before any Google tag. */}
        <script dangerouslySetInnerHTML={{ __html: consentDefaultScript }} />
        {/* One @graph for the business, the site and the service. FAQPage is added on the
            home page only, where the FAQ is actually visible. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData.graph) }} />
      </head>

      <body className="antialiased">
        <LangProvider site={site}>
          {children}
          <Suspense fallback={null}>
            <WhatsAppButton />
          </Suspense>
          <Analytics />
          <CookieConsent />
        </LangProvider>

        <script defer src="https://www.googletagmanager.com/gtag/js?id=AW-17737646735" />
        <script
          defer
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'AW-17737646735', { page_path: window.location.pathname });${gaId ? `
              gtag('config', '${gaId}');` : ""}
            `,
          }}
        />
      </body>
    </html>
  )
}
