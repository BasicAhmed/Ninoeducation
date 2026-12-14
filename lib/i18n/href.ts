import type { Lang } from "./dictionaries";

/**
 * The URL of an internal page in the given language. English pages must
 * link to /en/* so search engines crawling the English site stay on
 * English URLs instead of being sent back to the Arabic ones.
 */
export function localHref(lang: Lang, href: string) {
  if (lang !== "en" || !href.startsWith("/") || href.startsWith("/en/") || href === "/en") return href;
  // Dashboard and admin are behind login and not language-routed.
  if (href.startsWith("/dashboard") || href.startsWith("/admin") || href.startsWith("/api")) return href;
  return href === "/" ? "/en" : `/en${href}`;
}
