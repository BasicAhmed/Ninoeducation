// Spam checks for public forms (the "book a call" form first). Bots are
// never told they were caught: they get the normal thank-you page and
// nothing is saved or emailed.

const LINK = /(https?:\/\/|www\.|\.(com|net|org|ru|xyz|top|info|biz|io|shop|site|online)\b|\[url|<a\s|href=)/i;
const FOREIGN_SCRIPT = /[\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/; // Cyrillic, CJK, Japanese, Korean
const SPAM_WORDS = /\b(seo|backlinks?|casino|crypto ?invest|bitcoin|forex|viagra|loan offer|web ?design services|rank your (site|website)|guest post|traffic to your|lead generation|promote your|whatsapp marketing|telegram)\b/i;
const DISPOSABLE = /@(mailinator|guerrillamail|10minutemail|tempmail|temp-mail|yopmail|trashmail|sharklasers|getnada|dispostable|maildrop|fakeinbox|throwawaymail)\./i;

export type BookingFields = { name: string; email: string; whatsapp: string; topic: string | null; preferredDate: string; referenceCode?: string | null; createdAt?: string };

/** Random bot strings like "CWnFzHlzQxLASQiykvEZKvu": long words with capitals scattered inside. */
function gibberish(text: string) {
  return text.split(/\s+/).some((w) => {
    if (!/^[A-Za-z]{8,}$/.test(w)) return false;
    const innerCaps = (w.slice(1).match(/[A-Z]/g) ?? []).length;
    const noVowelRun = /[^aeiouAEIOU]{6,}/.test(w);
    return innerCaps >= 3 || (innerCaps >= 2 && noVowelRun);
  });
}

/** Returns why a booking looks like spam, or null if it looks real. */
export function bookingSpamReason(b: BookingFields): string | null {
  const text = `${b.name} ${b.topic ?? ""}`;
  if (LINK.test(text)) return "link";
  if (FOREIGN_SCRIPT.test(text)) return "script";
  if (SPAM_WORDS.test(text)) return "keywords";
  if (gibberish(`${text} ${b.referenceCode ?? ""}`)) return "gibberish";
  // Real reference codes look like NE-1234; anything else in that box is noise.
  if (b.referenceCode && !/^[A-Z]{2,4}-?[A-Z0-9]{3,8}$/i.test(b.referenceCode.trim())) return "reference";
  if (b.name.length < 2 || b.name.length > 60 || /\d{3,}|[<>{}@]/.test(b.name)) return "name";
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(b.email) || DISPOSABLE.test(b.email)) return "email";
  // "d.a.v.i.de.a.c.cetta1@gmail.com": the dot trick bots use to reuse one Gmail inbox.
  if (/@g(oogle)?mail\.com$/i.test(b.email) && (b.email.split("@")[0].match(/\./g) ?? []).length >= 3) return "email-dots";
  const digits = b.whatsapp.replace(/\D/g, "");
  if (/[a-z]/i.test(b.whatsapp) || digits.length < 7 || digits.length > 15 || /^(\d)\1+$/.test(digits)) return "phone";
  // The requested day must be on/after the day the request was made (old rows: their own created date).
  const d = Date.parse(b.preferredDate);
  const madeAt = b.createdAt ? Date.parse(b.createdAt) : Date.now();
  if (Number.isNaN(d) || d < madeAt - 36 * 3600_000 || d > madeAt + 366 * 24 * 3600_000) return "date";
  return null;
}

/** Form-timing check: the hidden token is set by the browser when the form loads. Humans need more than 3 seconds. */
export function tooFastOrMissing(token: string | null) {
  const t = Number(token);
  if (!t) return true; // no JavaScript ran: almost always a bot
  const age = Date.now() - t;
  return age < 3000 || age > 6 * 3600_000;
}

// Per-instance burst limit by IP (serverless instances are short-lived,
// so this only catches floods; the email/phone de-dupe catches repeats).
const hits = new Map<string, number[]>();
export function ipBurst(ip: string | null, max = 3, windowMs = 10 * 60_000) {
  if (!ip) return false;
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((x) => now - x < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}
