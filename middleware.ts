import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// The site's language used to be controlled purely by a cookie, which
// means Googlebot — which never carries a cookie — could only ever see
// the Arabic version of every page, no matter how much English content
// existed. Every guide, every page: invisible to English search.
//
// This middleware makes /en and /en/* real, crawlable URLs. A request
// to /en/schools is rewritten internally to the same /schools route
// (no duplicate page files needed) with a header set that tells
// getLang() to render English regardless of any cookie. Bare paths
// (/schools) are completely unaffected — they keep working exactly as
// they did before, cookie and all, so nothing about the existing
// Arabic experience or any already-indexed Arabic URL changes.
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // A doubled prefix (/en/en/...) was produced by an old linking bug
  // and may still be in Google's index; collapse it permanently.
  if (pathname === "/en/en" || pathname.startsWith("/en/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^(\/en)+(?=\/|$)/, "/en");
    return NextResponse.redirect(url, 308);
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const strippedPath = pathname === "/en" ? "/" : pathname.slice(3);
    const url = request.nextUrl.clone();
    url.pathname = strippedPath;

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nino-lang", "en");

    return withCountry(request, NextResponse.rewrite(url, { request: { headers: requestHeaders } }));
  }

  // South Africans arriving on the Arabic homepage get the English site,
  // unless they chose a language themselves. Crawlers are left alone so
  // Google keeps indexing both versions.
  if (
    pathname === "/" &&
    request.headers.get("x-vercel-ip-country") === "ZA" &&
    !request.cookies.get("lang") &&
    !/bot|crawl|spider|slurp|preview/i.test(request.headers.get("user-agent") ?? "")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/en";
    return NextResponse.redirect(url, 307);
  }

  return withCountry(request, NextResponse.next());
}

// Lets client components show local touches (rand prices for South
// Africans) without making pages dynamic.
function withCountry(request: NextRequest, res: NextResponse) {
  const cc = request.headers.get("x-vercel-ip-country");
  if (cc && /^[A-Z]{2}$/.test(cc) && request.cookies.get("nino_cc")?.value !== cc) {
    res.cookies.set("nino_cc", cc, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  }
  return res;
}

export const config = {
  // Runs on every path except static assets, images, and API/admin
  // internals that don't need language rewriting.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|api/).*)"],
};
