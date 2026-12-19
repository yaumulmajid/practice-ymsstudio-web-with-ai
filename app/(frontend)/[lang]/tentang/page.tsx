// About page (/tentang, /en/tentang): who the studio is. This is the page search engines
// and AI assistants read to resolve "YMS Studio" as an entity, so everything on it is a
// fact already published elsewhere on the site — services, process, address, hours.
import Link from "next/link"
import Image from "next/image"
import { notFound } from "next/navigation"
import { ArrowUpRight, Check, MapPin } from "lucide-react"
import CTA from "@/components/cta"
import { Reveal } from "@/components/motion"
import { Breadcrumbs, JsonLd, PageHero, Shell } from "@/components/page-shell"
import { getPosts, getSite } from "@/lib/content"
import { ABOUT_LISTED, blogPath, isLang, localePath, PATHS, waLink } from "@/lib/i18n"
import { absUrl, breadcrumbLd, crumbs, pageMetadata } from "@/lib/page-meta"
import { LOCAL_CITIES, LOCAL_SHORT, locals, services } from "@/lib/page-content/services"
import { pui } from "@/lib/pages-ui"
import { ID } from "@/lib/seo"

type Props = { params: Promise<{ lang: string }> }

export const generateMetadata = async ({ params }: Props) => {
  const { lang } = await params
  if (!isLang(lang)) return {}
  const a = pui[lang].about
  return pageMetadata({ lang, path: PATHS.about, title: `${a.title} ${a.em}`.replace(/^./, (x) => x.toUpperCase()), description: a.intro, noindex: !ABOUT_LISTED })
}

export default async function Page({ params }: Props) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const a = pui[lang].about
  const u = pui[lang]
  const site = await getSite(lang)
  const posts = (await getPosts(lang)).slice(0, 2)
  const t = site.dict
  const trail = [{ name: a.label, path: PATHS.about }]
  const wa = waLink(site.settings.waNumber, t.wa.general)
  const projects = site.projects.slice(0, 3)

  const aboutLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `${a.title} ${a.em}`,
    description: a.intro,
    url: absUrl(lang, PATHS.about),
    inLanguage: lang === "id" ? "id-ID" : "en-US",
    // The page is about the business, and the person is its main subject — both already
    // defined in the site-wide @graph, so this only points at them.
    about: { "@id": ID.org },
    mainEntity: { "@id": ID.person },
  }

  return (
    <Shell>
      <JsonLd data={breadcrumbLd(lang, trail)} />
      <JsonLd data={aboutLd} />
      <div className="mx-auto max-w-6xl px-5 pb-24 sm:px-8 md:pb-32">
        <Breadcrumbs items={crumbs(lang, trail)} />
        <PageHero label={a.label} title={a.title} em={a.em} text={a.intro}>
          <Reveal delay={220} className="mt-8 flex flex-wrap gap-3">
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-3 text-sm font-medium text-white transition-all duration-500 hover:-translate-y-0.5 hover:bg-brand-deep"
            >
              {u.contact.waValue}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition-transform duration-500 group-hover:rotate-45">
                <ArrowUpRight size={16} />
              </span>
            </a>
            <Link href={localePath(lang, PATHS.brief)} className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-5 py-3 text-sm font-medium text-ink transition-colors duration-300 hover:border-ink/25">
              {u.footer.brief}
            </Link>
          </Reveal>
        </PageHero>

        {/* At a glance — the facts an answer engine needs in one block. */}
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{a.factsTitle}</h2>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {a.facts.map((f, i) => (
              <Reveal key={f.title} delay={i * 70} className="rounded-[24px] border border-ink/[0.07] bg-white p-6">
                <dt className="text-xs font-medium uppercase tracking-[0.18em] text-brand-deep">{f.title}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-ink/70">{f.text}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        {/* What we do */}
        <section className="mt-24">
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{a.whatTitle}</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/55">{a.whatText}</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {services.map((s, i) => (
              <Reveal key={s.slug} delay={(i % 2) * 80} className="h-full">
                <li className="h-full">
                  <Link
                    href={localePath(lang, PATHS.service(s.slug))}
                    className="group flex h-full flex-col rounded-[24px] border border-ink/[0.07] bg-white p-6 transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(11,18,32,0.2)]"
                  >
                    <h3 className="text-lg font-semibold tracking-[-0.02em] text-ink">{s.copy[lang].name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/60">{s.copy[lang].description}</p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium text-ink">
                      {u.service.label} <ArrowUpRight size={15} className="transition-transform duration-500 group-hover:rotate-45" />
                    </span>
                  </Link>
                </li>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* How we work — the same process steps the home page shows, from the CMS. */}
        {t.services.steps.length > 0 && (
          <section className="mt-24">
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{a.howTitle}</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {t.services.steps.map((step, i) => (
                <Reveal key={step.title} delay={i * 70} className="rounded-[24px] border border-ink/[0.07] bg-white p-6">
                  <li>
                    <p className="font-serif text-2xl italic text-brand">0{i + 1}</p>
                    <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-ink">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/60">{step.text}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>
        )}

        {/* Who */}
        <section className="mt-24">
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{a.whoTitle}</h2>
          <Reveal delay={80} className="mt-8 flex flex-col gap-6 rounded-[28px] border border-ink/[0.07] bg-white p-7 sm:flex-row sm:items-start sm:p-9">
            {/* Monogram, matching the article author box. public/myFoto.webp is a real photo
                and would be stronger here, but it is not published anywhere on the site yet. */}
            <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full bg-ink font-serif text-3xl italic text-white" aria-hidden="true">
              Y
            </span>
            <div>
              <p className="text-xl font-semibold tracking-[-0.02em] text-ink">{u.blog.authorName}</p>
              <p className="mt-0.5 text-sm text-ink/50">{u.blog.authorRole}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink/65 sm:text-base">{u.blog.authorBio}</p>
              {posts.length > 0 && (
                <ul className="mt-5 space-y-2">
                  {posts.map((p) => (
                    <li key={p.slug}>
                      <Link href={blogPath(lang, p.slug)} className="text-sm font-medium text-brand-deep underline decoration-brand/30 underline-offset-4 hover:decoration-brand">
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </section>

        {/* Where */}
        <section className="mt-24">
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{a.areasTitle}</h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/55">{a.areasText}</p>
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {LOCAL_CITIES.map((c) => (
              <li key={c}>
                <Link
                  href={localePath(lang, PATHS.local(c))}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-4 py-2 text-sm text-ink/70 transition-colors duration-300 hover:border-ink/25 hover:text-ink"
                >
                  <MapPin size={14} className="text-brand" />
                  {LOCAL_SHORT[c] ?? locals[c].label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Recent work */}
        {projects.length > 0 && (
          <section className="mt-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{a.workTitle}</h2>
              <Link href={`${localePath(lang, "/")}#work`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 transition-colors hover:text-ink">
                {a.workCta} <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {projects.map((p, i) => (
                <Reveal key={p.slug} delay={i * 80} className="h-full">
                  <Link
                    href={localePath(lang, PATHS.project(p.slug))}
                    className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-ink/[0.07] bg-white p-3 transition-[transform,box-shadow] duration-700 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(11,18,32,0.2)]"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] bg-ink/5">
                      {p.image && <Image src={p.image} alt={p.title} fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover transition-transform duration-[1200ms] group-hover:scale-[1.04]" />}
                    </div>
                    <div className="p-4 pt-5">
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-brand-deep">{p.category}</p>
                      <h3 className="mt-2 text-lg font-semibold leading-snug tracking-[-0.02em] text-ink">{p.title}</h3>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* What's included in every build — straight from the CMS pricing list. */}
        {t.pricing.included.length > 0 && (
          <section className="mt-24">
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">{t.pricing.titleA} {t.pricing.titleEm}</h2>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {t.pricing.included.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink/70">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <CTA />
      <div className="h-3 sm:h-5" />
    </Shell>
  )
}
