"use server"

// Project brief form → "leads" collection in the CMS (an email goes out when SMTP is set).
// Spam protection: hidden honeypot field, minimum fill time, and a per-IP rate limit.
import { headers } from "next/headers"
import { getPayloadClient } from "@/lib/payload"
import { isLang, type Lang } from "@/lib/i18n"

export type LeadState = { ok: boolean; conversionId?: string; error?: "required" | "phone" | "email" | "rate" | "server" }

const WINDOW_MS = 60 * 60 * 1000
const MAX_PER_WINDOW = 5
const hits = new Map<string, number[]>()

function rateLimited(ip: string) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear() // keep memory bounded
  return recent.length > MAX_PER_WINDOW
}

const field = (form: FormData, name: string, max: number) => String(form.get(name) ?? "").trim().slice(0, max)

/** Visit attribution saved by components/analytics.tsx (JSON in a hidden field). */
function attribution(form: FormData) {
  let a: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(String(form.get("attribution") || "{}"))
    if (parsed && typeof parsed === "object") a = parsed
  } catch {
    /* ignore malformed input */
  }
  const str = (k: string, max: number) => (typeof a[k] === "string" ? (a[k] as string).trim().slice(0, max) : "")
  const ads = Boolean(str("gclid", 200))
  return {
    utmSource: str("source", 100) || (ads ? "google" : ""),
    utmMedium: str("medium", 100) || (ads ? "cpc" : ""),
    utmCampaign: str("campaign", 150),
    referrer: str("referrer", 200),
    landingPage: str("landing", 300),
  }
}

/** Indonesian numbers: "0812…" / "+62 812…" → "62812…". */
function normalizePhone(raw: string) {
  let digits = raw.replace(/\D/g, "")
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`
  return digits
}

export async function submitLead(_prev: LeadState, form: FormData): Promise<LeadState> {
  // Bots fill every field (honeypot) or submit instantly; pretend success so they don't retry.
  if (field(form, "website", 200)) return { ok: true }
  const startedAt = Number(form.get("startedAt") || 0)
  if (startedAt && Date.now() - startedAt < 2500) return { ok: true }

  const name = field(form, "name", 100)
  const whatsapp = normalizePhone(field(form, "whatsapp", 30))
  const email = field(form, "email", 160)
  if (!name || !field(form, "whatsapp", 30)) return { ok: false, error: "required" }
  if (whatsapp.length < 9 || whatsapp.length > 15) return { ok: false, error: "phone" }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "email" }

  const h = await headers()
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim()
  if (rateLimited(ip)) return { ok: false, error: "rate" }

  const langValue = field(form, "lang", 4)
  const lang: Lang = isLang(langValue) ? langValue : "id"
  try {
    const payload = await getPayloadClient()
    const lead = await payload.create({
      collection: "leads",
      data: {
        name,
        business: field(form, "business", 120),
        whatsapp,
        email: email || undefined,
        service: field(form, "service", 80),
        budget: field(form, "budget", 60),
        timeline: field(form, "timeline", 60),
        message: field(form, "message", 3000),
        estimate: field(form, "estimate", 1500),
        sourcePage: field(form, "sourcePage", 300),
        ...attribution(form),
        status: "new",
        lang,
      },
      overrideAccess: true,
    })
    // Only a persisted lead receives an opaque conversion identifier.
    return { ok: true, conversionId: `yms-brief-${lead.id}` }
  } catch (err) {
    console.error("Lead submission failed", err)
    return { ok: false, error: "server" }
  }
}
