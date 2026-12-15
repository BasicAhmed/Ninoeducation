import { headers } from "next/headers";

/** Country of the current visitor (Vercel geo header), e.g. "ZA", "EG". */
export async function visitorCountry() {
  const c = (await headers()).get("x-vercel-ip-country");
  return c && /^[A-Z]{2}$/.test(c) ? c : null;
}

/** South African visitors see rand prices and local wording. */
export async function isSAVisitor() {
  return (await visitorCountry()) === "ZA";
}
