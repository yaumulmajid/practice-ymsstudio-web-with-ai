// English URLs for pages whose route files live under Indonesian segments.
//
// The app only has one set of routes (app/(frontend)/[lang]/layanan/..., /karya/... and so
// on). This table is what makes the English site speak English in the address bar: it is
// read by localePath() when building every link, canonical and sitemap entry, and by
// proxy.ts, which rewrites an English request onto the Indonesian route and permanently
// redirects the old English URL to the new one.
//
// Keys are the Indonesian path exactly as PATHS produces it. A path with no entry falls
// back to itself, so a new page keeps working — it just stays Indonesian until listed here.

/** Whole paths that differ between the two languages. */
const PAGE: Record<string, string> = {
  "/kontak": "/contact",
  "/mulai-proyek": "/start-a-project",
  "/kalkulator-biaya": "/cost-calculator",
  "/tentang": "/about",
  "/kebijakan-privasi": "/privacy-policy",
  "/syarat-layanan": "/terms-of-service",
  // Service pages (/layanan/<slug>).
  "/layanan/jasa-landing-page": "/services/landing-page",
  "/layanan/jasa-company-profile": "/services/company-profile",
  "/layanan/jasa-toko-online": "/services/online-store",
  "/layanan/jasa-web-app": "/services/web-app",
  "/layanan/jasa-website-white-label": "/services/white-label",
  // Local pages (/jasa-website-<city>).
  "/jasa-website-cikarang": "/web-design-cikarang",
  "/jasa-website-bekasi": "/web-design-bekasi",
  "/jasa-website-jakarta": "/web-design-jakarta",
  "/jasa-website-karawang": "/web-design-karawang",
  "/jasa-website-depok": "/web-design-depok",
}

/**
 * Segments translated with the rest of the path kept as is. Case-study slugs come from the
 * CMS and are the client's name, so only the folder changes: /karya/woodnest → /work/woodnest.
 */
const SEGMENT: Record<string, string> = {
  "/karya/": "/work/",
}

const PAGE_BACK: Record<string, string> = Object.fromEntries(Object.entries(PAGE).map(([id, en]) => [en, id]))
const SEGMENT_BACK: Record<string, string> = Object.fromEntries(Object.entries(SEGMENT).map(([id, en]) => [en, id]))

const translate = (path: string, whole: Record<string, string>, segment: Record<string, string>) => {
  if (whole[path]) return whole[path]
  for (const [from, to] of Object.entries(segment)) if (path.startsWith(from)) return to + path.slice(from.length)
  return path
}

/** Indonesian path → the English URL the English site shows. */
export const toEnPath = (path: string) => translate(path, PAGE, SEGMENT)

/** English URL → the Indonesian path the route files actually live at. */
export const toIdPath = (path: string) => translate(path, PAGE_BACK, SEGMENT_BACK)

/** True when an English URL is the old, untranslated one and should be redirected. */
export const isStaleEnPath = (path: string) => toEnPath(path) !== path
