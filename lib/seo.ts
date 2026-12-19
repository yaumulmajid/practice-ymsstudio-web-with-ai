// SEO: shared metadata pieces and JSON-LD structured data per language.
import type { Metadata } from "next"
import type { SiteData } from "@/lib/content"

const BASE = "https://ymsstudio.id"
/** Stable node ids. Every page points at these instead of repeating the business inline,
 *  so search engines and LLMs resolve one entity rather than a dozen look-alikes. */
export const ID = {
  org: `${BASE}/#organization`,
  website: `${BASE}/#website`,
  service: `${BASE}/#service`,
} as const

/** Topics the studio actually works in — the explicit topical-authority signal for AI search. */
const KNOWS_ABOUT = {
  id: [
    "Pembuatan website",
    "Desain web",
    "Pengembangan web",
    "Landing page",
    "Company profile",
    "Toko online",
    "Web app custom",
    "WordPress",
    "Next.js",
    "SEO lokal",
    "Optimasi kecepatan website",
    "Website untuk UMKM",
  ],
  en: [
    "Website development",
    "Web design",
    "Landing page design",
    "Company profile websites",
    "E-commerce development",
    "Custom web applications",
    "WordPress",
    "Next.js",
    "Local SEO",
    "Website performance optimisation",
    "White-label web development",
  ],
} as const

// Structured data JSON-LD
export function buildStructuredData(site: SiteData) {
  const faqs = site.dict.faq.items
  const { settings } = site
  const en = site.lang === "en"
  const social = [settings.instagram, settings.facebook].filter(Boolean)
  const rated = site.dict.reviews.items.filter((r) => r.rating >= 1 && r.rating <= 5 && r.name)

  // One business node. ProfessionalService is a LocalBusiness, which is an Organization:
  // the three separate nodes this used to emit described the same thing three times.
  const organization = {
    "@type": "ProfessionalService",
    "@id": ID.org,
    // Must match the Google Business Profile name exactly (same in every language: one business).
    name: "YMS Studio - Jasa Pembuatan Website",
    alternateName: "YMS Studio",
    url: BASE,
    image: `${BASE}/logo.webp`,
    logo: { "@type": "ImageObject", "@id": `${BASE}/#logo`, url: `${BASE}/logo.webp` },
    description: en
      ? "Web design and development studio in Cikarang, Indonesia: landing pages, company profiles, online stores, custom web apps, and white-label work for agencies. Fast, mobile-friendly, SEO-ready, from IDR 2 million."
      : "Jasa pembuatan website profesional untuk UMKM Indonesia. Cepat, mobile-friendly, SEO-ready, mulai Rp 2 juta, dan bergaransi.",
    telephone: `+${settings.waNumber}`,
    priceRange: "Rp 2.000.000 - Rp 6.000.000",
    currenciesAccepted: "IDR",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Graha Asri, Jl. Citanduy Timur 1A, Lavender Hijau Blok UU No. 6, Simpangan, Cikarang Utara",
      addressLocality: "Kabupaten Bekasi",
      addressRegion: "Jawa Barat",
      postalCode: "17534",
      addressCountry: "ID",
    },
    geo: { "@type": "GeoCoordinates", latitude: -6.2788885, longitude: 107.1836068 },
    ...(settings.mapsUrl ? { hasMap: settings.mapsUrl } : {}),
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "08:00",
        closes: "20:00",
      },
    ],
    sameAs: [...social, `https://wa.me/${settings.waNumber}`],
    knowsAbout: KNOWS_ABOUT[site.lang],
    knowsLanguage: ["id", "en"],
    serviceType: en
      ? ["Web Design", "Web Development", "Landing Page Design", "Company Profile Website", "Online Store Development", "Custom Web App Development", "WordPress Development", "Next.js Development", "White-Label Web Development"]
      : [
          "Jasa Website UMKM",
          "Jasa Landing Page",
          "Jasa Toko Online",
          "Jasa Company Profile",
          "Jasa WordPress",
          "Jasa Website Bisnis Kecil",
          "Website",
          "Jasa Website",
        ],
    areaServed: [{ "@type": "Country", name: "Indonesia" }, { "@type": "Place", name: en ? "Worldwide (remote)" : "Seluruh dunia (online)" }],
    // Rating from the reviews actually published in the CMS (never a made-up count).
    ...(rated.length
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: (rated.reduce((sum, r) => sum + r.rating, 0) / rated.length).toFixed(1),
            reviewCount: String(rated.length),
            bestRating: "5",
            worstRating: "1",
          },
          review: rated.slice(0, 5).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.name },
            reviewBody: r.quote,
            reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5", worstRating: "1" },
          })),
        }
      : {}),
  }

  const website = {
    "@type": "WebSite",
    "@id": ID.website,
    url: BASE,
    name: en ? "YMS Studio — Web Design & Development Company in Indonesia" : "YMS Studio — Jasa Website UMKM Profesional (Desain Custom & Bergaransi)",
    inLanguage: en ? "en-US" : "id-ID",
    publisher: { "@id": ID.org },
  }

  const service = {
    "@type": "Service",
    "@id": ID.service,
    serviceType: en ? "Web Design & Development" : "Jasa Pembuatan Website UMKM",
    provider: { "@id": ID.org },
    areaServed: { "@type": "Country", name: "Indonesia" },
    description: en
      ? "Professional web design and development from Indonesia: landing pages, online stores, and company profiles from IDR 2 million, plus custom web apps."
      : "Jasa pembuatan website profesional untuk UMKM Indonesia. Termasuk landing page, toko online, company profile mulai Rp 2 juta.",
    offers: {
      "@type": "Offer",
      price: "2000000",
      priceCurrency: "IDR",
      availability: "https://schema.org/InStock",
      url: BASE,
    },
  }

  return {
    /** One @graph for the whole site, emitted on every page by site-document.tsx. */
    graph: { "@context": "https://schema.org", "@graph": [organization, website, service] },
    /** FAQPage is emitted only where the FAQ is actually visible (the home page). */
    faq: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  }
}

export const SITE = "https://ymsstudio.id"
// JPEG, not WebP: several link-preview scrapers (WhatsApp, LinkedIn) do not render WebP.
export const OG_IMAGE = `${SITE}/og-image.jpg`

export function buildMetadata(site: SiteData): Metadata {
  const { lang } = site
  const t = site.dict.meta
  const url = lang === "id" ? SITE : `${SITE}/en`
  return {
    metadataBase: new URL(SITE),
    title: t.title,
    description: t.description,
    authors: [{ name: "YMS Studio" }],
    creator: "YMS Studio",
    publisher: "YMS Studio",
    openGraph: {
      title: t.title,
      description: t.description,
      type: "website",
      locale: t.ogLocale,
      alternateLocale: lang === "id" ? ["en_US"] : ["id_ID"],
      url,
      siteName: "YMS Studio",
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: t.title, type: "image/jpeg" }],
    },
    twitter: {
      card: "summary_large_image",
      title: t.title,
      description: t.description,
      images: [OG_IMAGE],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
    },
    verification: { google: "N8RuJSquQF6x7Ic0l1pLNKa3uGpnQGdhrv7AKAuCW70" },
    alternates: {
      canonical: url,
      languages: { id: SITE, en: `${SITE}/en`, "x-default": SITE },
    },
  }
}
