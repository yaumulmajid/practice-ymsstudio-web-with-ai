// URL scheme: "/" + "/blog/..." are Indonesian, "/en/..." is English.
// Internally every public page lives under app/(frontend)/[lang], so Indonesian
// requests are rewritten to /id/... (the address bar keeps the clean URL).
import { NextResponse, type NextRequest } from "next/server"
import { isStaleEnPath, toEnPath, toIdPath } from "@/lib/routes"

/** Marks a request this proxy has already rewritten, so a second pass does not redirect it. */
const REWRITTEN = "x-yms-rewritten"
/** Next's generated metadata images (opengraph-image-<hash>, twitter-image-<hash>, icon…). */
const isMetadataImage = (path: string) => /\/(opengraph-image|twitter-image|apple-icon|icon)(-|\/|$)/.test(path)

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  // One canonical host: www.ymsstudio.id → ymsstudio.id (301). Needs nginx to pass the Host header.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? ""
  if (host.startsWith("www.")) {
    return NextResponse.redirect(`https://${host.slice(4)}${pathname}${search}`, 301)
  }

  // /en/... is a real public path, but its URLs are English (lib/routes.ts) while the route
  // files live under the Indonesian segments. Translate the request onto the route, and send
  // the old untranslated URL to the new one so the two never both answer.
  if (/^\/en(\/|$)/.test(pathname)) {
    if (request.headers.get(REWRITTEN) || isMetadataImage(pathname)) return NextResponse.next()
    const rest = pathname.slice(3) || "/"
    if (isStaleEnPath(rest)) {
      const to = toEnPath(rest)
      return NextResponse.redirect(new URL(`/en${to === "/" ? "" : to}${search}`, request.url), 301)
    }
    const onRoute = toIdPath(rest)
    if (onRoute === rest) return NextResponse.next()
    return rewriteTo(request, `/en${onRoute === "/" ? "" : onRoute}`)
  }

  // /id/... is internal only. Our own rewrite carries the marker header (the proxy can
  // run again for it). Anything else is an outside request that would serve a second
  // copy of a clean URL, so it is redirected — except the metadata images, whose URLs
  // Next derives from the real route path and which social scrapers fetch directly.
  if (/^\/id(\/|$)/.test(pathname)) {
    if (request.headers.get(REWRITTEN) || isMetadataImage(pathname)) return NextResponse.next()
    return NextResponse.redirect(new URL(`${pathname.slice(3) || "/"}${search}`, request.url), 301)
  }

  return rewriteTo(request, `/id${pathname === "/" ? "" : pathname}`)
}

/** Rewrite onto an internal route, marking the request so a second pass leaves it alone. */
function rewriteTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  const headers = new Headers(request.headers)
  headers.set(REWRITTEN, "1")
  return NextResponse.rewrite(url, { request: { headers } })
}

export const config = {
  // Skip the CMS (/admin, /api), Next internals and files (sitemap.xml, robots.txt, images...),
  // except the Indonesian blog feed, which lives under [lang] like the other pages.
  matcher: ["/((?!admin|api|_next|.*\\..*).*)", "/blog/feed.xml"],
}
