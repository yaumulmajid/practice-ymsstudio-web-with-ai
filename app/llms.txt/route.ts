// /llms.txt — a plain-text index of the site for AI assistants and crawlers that
// look for one (https://llmstxt.org). Generated from the CMS and the page content
// modules, so it cannot drift from what the site actually publishes.
import { getPosts, getSite } from "@/lib/content"
import { ABOUT_LISTED, blogPath, localePath, PATHS } from "@/lib/i18n"
import { LOCAL_CITIES, locals, services } from "@/lib/page-content/services"
import { SITE } from "@/lib/seo"

export const dynamic = "force-dynamic"

const line = (title: string, path: string, note: string) => `- [${title}](${SITE}${path === "/" ? "" : path}): ${note}`

export async function GET() {
  const [site, posts] = await Promise.all([getSite("id"), getPosts("id")])
  const { dict, settings } = site
  const tiers = dict.pricing.tiers.map((t) => `${t.name} (Rp ${t.price}, ${t.timeline})`).join("; ")

  const body = `# YMS Studio

> ${dict.meta.description}

Studio pembuatan website di Cikarang Utara, Kabupaten Bekasi, Jawa Barat, Indonesia.
Melayani klien di seluruh Indonesia secara online, dan tatap muka di area Cikarang dan Bekasi.
Situs tersedia dalam dua bahasa: Indonesia di ${SITE} dan Inggris di ${SITE}/en.

${tiers ? `Paket: ${tiers}.\n` : ""}Kontak: WhatsApp +${settings.waNumber}${settings.email ? `, email ${settings.email}` : ""}.

## Halaman utama

${line("Beranda", "/", "Ringkasan layanan, karya, harga, dan FAQ")}
${ABOUT_LISTED ? line("Tentang YMS Studio", PATHS.about, "Siapa studio ini, cara kerja, lokasi, dan area layanan") + "\n" : ""}${line("Kontak & brief proyek", PATHS.brief, "Cara menghubungi studio dan formulir brief")}
${line("Kalkulator biaya", PATHS.calculator, "Estimasi biaya website berdasarkan kebutuhan")}
${line("Blog", blogPath("id"), "Panduan tentang website, SEO, dan pemasaran digital untuk UMKM")}

## Layanan

${services.map((s) => line(s.copy.id.name, PATHS.service(s.slug), s.copy.id.description)).join("\n")}

## Halaman kota

${LOCAL_CITIES.map((c) => line(locals[c].copy.id.name, PATHS.local(c), locals[c].copy.id.description)).join("\n")}

## Karya

${site.projects.map((p) => line(p.title, PATHS.project(p.slug), p.description)).join("\n")}

## Artikel

${posts.map((p) => line(p.title, blogPath("id", p.slug), p.excerpt)).join("\n")}

## Lainnya

${line("Kebijakan privasi", PATHS.privacy, "Bagaimana data pengunjung diperlakukan")}
${line("Syarat layanan", PATHS.terms, "Ketentuan kerja sama")}
${line("Versi bahasa Inggris", localePath("en", "/"), "The same site in English")}
${line("RSS blog", `${blogPath("id")}/feed.xml`, "Feed artikel terbaru")}
`

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=900, s-maxage=3600" },
  })
}
