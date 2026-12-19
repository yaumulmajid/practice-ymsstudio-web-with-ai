#!/usr/bin/env node
// Checks the things that have to be true for search engines and AI assistants to read
// the site at all. Run it against the live site after a deploy:
//
//   node scripts/seo-check.mjs                     (defaults to https://ymsstudio.id)
//   node scripts/seo-check.mjs http://localhost:3000
//
// Exits non-zero when a check fails, so CI can gate on it.

const BASE = (process.argv[2] || "https://ymsstudio.id").replace(/\/$/, "")

/** Page types worth checking: each exercises a different template and markup set. */
const PAGES = [
  "/",
  "/en",
  "/tentang",
  "/kontak",
  "/kalkulator-biaya",
  "/jasa-website-cikarang",
  "/layanan/jasa-toko-online",
  "/karya/woodnest",
  "/blog",
]

/** The crawlers that matter, plus a browser to compare against. */
const AGENTS = [
  ["GPTBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot"],
  ["OAI-SearchBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot"],
  ["ClaudeBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ClaudeBot/1.0; +claudebot@anthropic.com"],
  ["PerplexityBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot"],
  ["Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
  ["Bingbot", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"],
  ["browser", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"],
]

let failures = 0
let warnings = 0
const pass = (m) => console.log(`  \x1b[32m✓\x1b[0m ${m}`)
const fail = (m) => { failures++; console.log(`  \x1b[31m✗\x1b[0m ${m}`) }
/** Something to look at, not something broken: never fails the run. */
const warn = (m) => { warnings++; console.log(`  \x1b[33m!\x1b[0m ${m}`) }
const head = (m) => console.log(`\n\x1b[1m${m}\x1b[0m`)

const get = async (path, ua) => {
  const res = await fetch(`${BASE}${path}`, {
    headers: ua ? { "user-agent": ua } : {},
    redirect: "manual",
  })
  return { status: res.status, location: res.headers.get("location"), body: res.status < 300 ? await res.text() : "" }
}

/** Words a crawler can read without running JavaScript. */
const readableWords = (html) =>
  (html.split("<body")[1] || html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .split(/\s+/)
    .filter(Boolean).length

// ── 1. Can the crawlers read the page, and do they all get the same thing? ──────
async function checkCrawlers(path) {
  head(`Crawler access — ${path}`)
  const counts = []
  for (const [name, ua] of AGENTS) {
    const { status, body } = await get(path, ua)
    const words = status === 200 ? readableWords(body) : 0
    counts.push([name, status, words])
    if (status !== 200) fail(`${name}: HTTP ${status}`)
  }
  const ok = counts.filter(([, s]) => s === 200)
  if (!ok.length) return
  const browser = counts.find(([n]) => n === "browser")?.[2] ?? 0
  for (const [name, , words] of ok) {
    if (name === "browser") continue
    // Under 90% of what a browser gets means the page is cloaked or needs JavaScript.
    if (browser && words < browser * 0.9) fail(`${name}: ${words} words vs browser ${browser} — content withheld`)
  }
  if (!failures) pass(`all ${ok.length} agents served the same ${browser} words, no JavaScript needed`)
}

// ── 2. Is the structured data valid, and do its @id references resolve? ─────────
function checkJsonLd(path, html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1])
  if (!blocks.length) return fail(`${path}: no JSON-LD at all`)

  const nodes = [], refs = [], types = []
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk)
    if (!o || typeof o !== "object") return
    const keys = Object.keys(o)
    if (o["@id"] && o["@type"]) nodes.push(o["@id"])
    // A lone {"@id": ...} is a reference to a node defined elsewhere.
    else if (o["@id"] && keys.length === 1) refs.push(o["@id"])
    keys.forEach((k) => walk(o[k]))
  }
  for (const raw of blocks) {
    let parsed
    try { parsed = JSON.parse(raw) } catch (e) { fail(`${path}: JSON-LD does not parse — ${e.message}`); continue }
    // A block is one node, an array of nodes, or a @graph wrapper.
    const list = Array.isArray(parsed) ? parsed : parsed["@graph"] ? parsed["@graph"] : [parsed]
    for (const n of list) {
      if (!n["@type"]) { fail(`${path}: a JSON-LD node has no @type`); continue }
      types.push(Array.isArray(n["@type"]) ? n["@type"].join("+") : n["@type"])
    }
    walk(parsed)
  }
  const dangling = [...new Set(refs)].filter((r) => !nodes.includes(r))
  if (dangling.length) fail(`${path}: @id points at nothing — ${dangling.join(", ")}`)
  else pass(`${path}: ${types.join(", ")}`)
}

// ── 3. Canonical and hreflang ───────────────────────────────────────────────────
function checkHead(path, html) {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  if (!canonical) return fail(`${path}: no canonical`)
  const expected = `${BASE}${path === "/" ? "" : path}`
  if (canonical !== expected) fail(`${path}: canonical is ${canonical}, expected ${expected}`)

  const langs = [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/gi)].map((m) => m[1])
  if (langs.length && !langs.includes("x-default")) fail(`${path}: hreflang without x-default`)
  if (!html.includes('<meta name="description"')) fail(`${path}: no meta description`)
  const raw = html.match(/<title>([^<]*)<\/title>/)?.[1]
  if (!raw) return fail(`${path}: no title`)
  // Entities are one character on screen; counting the markup overstates the length.
  const title = raw.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z]+;/gi, " ")
  if (title.length > 60) warn(`${path}: title is ${title.length} chars — Google shows about 60: "${title}"`)
}

// ── 4. Files the crawlers look for ──────────────────────────────────────────────
async function checkFiles() {
  head("Crawler-facing files")
  for (const [file, must] of [["/robots.txt", "Sitemap:"], ["/sitemap.xml", "<loc>"], ["/llms.txt", "# YMS Studio"]]) {
    const { status, body } = await get(file)
    if (status !== 200) fail(`${file}: HTTP ${status}`)
    else if (!body.includes(must)) fail(`${file}: missing "${must}"`)
    else pass(`${file}`)
  }
  const { body } = await get("/sitemap.xml")
  const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const lastmods = (body.match(/<lastmod>/g) || []).length
  pass(`sitemap lists ${locs.length} URLs, ${lastmods} with a real lastmod`)
  // A sitemap must never list a URL that redirects or 404s. Checking all of them is what
  // catches a typo in the English route table (lib/routes.ts), which would otherwise show up
  // as a quietly redirecting URL months later.
  let bad = 0
  for (const u of locs) {
    const r = await fetch(u, { redirect: "manual" })
    if (r.status !== 200) { fail(`sitemap lists ${u} → HTTP ${r.status}${r.headers.get("location") ? " → " + r.headers.get("location") : ""}`); bad++ }
  }
  if (!bad) pass(`all ${locs.length} sitemap URLs answer 200 directly, none redirect`)

  // Every English URL should be in English: a leftover Indonesian segment means the route
  // table missed a page.
  const stale = locs.filter((u) => /\/en\//.test(u) && /\/(layanan|karya|kontak|tentang|kalkulator-biaya|kebijakan-privasi|syarat-layanan|jasa-website-)/.test(u))
  if (stale.length) fail(`English URLs still Indonesian: ${stale.join(", ")}`)
  else pass("every English URL in the sitemap uses an English path")
}

// ── 5. The internal /id/ path must never serve a second copy of a page ──────────
async function checkDuplicates() {
  head("Duplicate URLs")
  for (const p of ["/id", "/id/blog", "/id/kontak", "/id/jasa-website-bekasi"]) {
    const { status, location } = await get(p)
    if (status !== 301) fail(`${p}: HTTP ${status}, expected 301`)
    else if (location && location.includes("/id/")) fail(`${p}: redirects to ${location}, still under /id/`)
    else pass(`${p} → ${location}`)
  }
}

// ── 6. The share card has to be a format every scraper renders ──────────────────
async function checkOgImage() {
  head("Share card")
  const { body } = await get("/")
  const url = body.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
  if (!url) return fail("no og:image")
  const r = await fetch(url, { redirect: "manual" })
  const type = r.headers.get("content-type") || ""
  if (r.status !== 200) fail(`og:image returns ${r.status}`)
  else if (/webp/i.test(type)) fail(`og:image is ${type} — WhatsApp and LinkedIn do not render WebP`)
  else pass(`og:image ${type}`)
}

const main = async () => {
  console.log(`\nSEO / GEO / AEO check — ${BASE}`)
  await checkCrawlers("/jasa-website-cikarang")

  head("Structured data")
  const pages = []
  for (const p of PAGES) {
    const { status, body } = await get(p)
    if (status !== 200) { fail(`${p}: HTTP ${status}`); continue }
    pages.push([p, body])
    checkJsonLd(p, body)
  }

  head("Canonical, hreflang, title, description")
  const before = failures
  for (const [p, body] of pages) checkHead(p, body)
  if (failures === before) pass("every page has a self-referencing canonical, a title and a description")

  await checkFiles()
  await checkDuplicates()
  await checkOgImage()

  const note = warnings ? ` (${warnings} warning${warnings > 1 ? "s" : ""})` : ""
  console.log(failures ? `\n\x1b[31m${failures} check(s) failed\x1b[0m${note}\n` : `\n\x1b[32mAll checks passed\x1b[0m${note}\n`)
  process.exit(failures ? 1 : 0)
}

main().catch((e) => { console.error(e); process.exit(1) })
