/** Splits "Heading. Body" (or Arabic "العنوان: النص") into heading and body. */
export function splitClause(c: string): [string | null, string] {
  const m = c.match(/^([^.:،"]{2,48}?)[.:]\s+([\s\S]+)$/);
  return m ? [m[1], m[2]] : [null, c];
}
