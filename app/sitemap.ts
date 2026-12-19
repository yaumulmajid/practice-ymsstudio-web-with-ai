// /sitemap.xml — generated from the CMS on each request (no database at build time).
import type { MetadataRoute } from "next"
import { getPosts, getSite } from "@/lib/content"
import { ABOUT_LISTED, blogPagePath, blogPath, homePath, localePath, PATHS } from "@/lib/i18n"
import { BLOG_PER_PAGE, blogPageCount } from "@/components/blog/pagination"
import { LOCAL_CITIES, services } from "@/lib/page-content/services"
import { SITE } from "@/lib/seo"

const abs = (path: string) => `${SITE}${path === "/" ? "" : path}`

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [id, en, site] = await Promise.all([getPosts("id"), getPosts("en"), getSite("id")])
  const pair = (idPath: string, enPath: string) => ({ languages: { id: abs(idPath), en: abs(enPath) } })
  // lastModified is only ever a real date: a made-up one makes Google distrust every lastmod on the site.
  const newest = (list: typeof id) => list[0]?.updated || list[0]?.date || undefined

  const pages: MetadataRoute.Sitemap = [
    { url: abs(homePath("id")), lastModified: newest(id), changeFrequency: "weekly", priority: 1, alternates: pair(homePath("id"), homePath("en")) },
    { url: abs(homePath("en")), lastModified: newest(en), changeFrequency: "weekly", priority: 0.9, alternates: pair(homePath("id"), homePath("en")) },
    { url: abs(blogPath("id")), lastModified: newest(id), changeFrequency: "weekly", priority: 0.8, alternates: pair(blogPath("id"), blogPath("en")) },
    { url: abs(blogPath("en")), lastModified: newest(en), changeFrequency: "weekly", priority: 0.7, alternates: pair(blogPath("id"), blogPath("en")) },
  ]
  const posts = (list: typeof id, lang: "id" | "en", others: typeof id): MetadataRoute.Sitemap =>
    list.map((p) => ({
      url: abs(blogPath(lang, p.slug)),
      lastModified: p.updated || p.date || undefined,
      ...(p.cover ? { images: [`${SITE}${p.cover}`] } : {}),
      changeFrequency: "monthly",
      priority: 0.6,
      ...(others.some((o) => o.slug === p.slug) ? { alternates: pair(blogPath("id", p.slug), blogPath("en", p.slug)) } : {}),
    }))

  // Content pages share their path across languages (/x and /en/x).
  const shared = (path: string, priority: number, changeFrequency: "weekly" | "monthly" | "yearly" = "monthly", lastModified?: string): MetadataRoute.Sitemap =>
    (["id", "en"] as const).map((lang) => ({
      url: abs(localePath(lang, path)),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency,
      priority: lang === "id" ? priority : Math.round((priority - 0.1) * 10) / 10,
      alternates: pair(localePath("id", path), localePath("en", path)),
    }))
  const content: MetadataRoute.Sitemap = [
    ...services.flatMap((s) => shared(PATHS.service(s.slug), 0.9)),
    ...LOCAL_CITIES.flatMap((c) => shared(PATHS.local(c), c === "cikarang" || c === "bekasi" ? 0.9 : 0.8)),
    ...(ABOUT_LISTED ? shared(PATHS.about, 0.7) : []),
    ...shared(PATHS.calculator, 0.7),
    ...shared(PATHS.brief, 0.6),
    ...site.projects.flatMap((p) => shared(PATHS.project(p.slug), 0.6, "monthly", p.updated || undefined)),
    ...shared(PATHS.privacy, 0.2, "yearly"),
    ...shared(PATHS.terms, 0.2, "yearly"),
  ]

  // Blog index pages 2..n: linked from /blog and indexable, so they belong in the sitemap.
  const paged = (["id", "en"] as const).flatMap((lang) => {
    const list = lang === "id" ? id : en
    return Array.from({ length: blogPageCount(list.length) - 1 }, (_, i) => ({
      url: abs(blogPagePath(lang, i + 2)),
      lastModified: list[(i + 1) * BLOG_PER_PAGE]?.updated || undefined,
      changeFrequency: "weekly" as const,
      priority: lang === "id" ? 0.4 : 0.3,
    }))
  })

  return [...pages, ...content, ...paged, ...posts(id, "id", en), ...posts(en, "en", id)]
}
