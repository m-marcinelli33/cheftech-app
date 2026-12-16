// Shared rules for which search results are real, single-recipe pages.
// Used both for what users see and for what enters the shared index.

const BLOCKED_HOSTS = [
  "nytimes.com",
  "youtube.com",
  "pinterest.com",
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "reddit.com",
];

const COLLECTION_PATH = /\/(collections?|galler(y|ies)|roundups?|categor(y|ies)|tags?)\//;
const LISTICLE_TITLE = /^\s*\d+\+?\s.*\b(ideas|ways|dishes|meals|dinners)\b/i;

export function cleanRecipeTitle(value: string): string {
  let cleaned = value.replace(/\s*(\.\.\.|\u2026)\s*$/, "").trim();
  const withoutSite = cleaned
    .replace(/\s+[-|\u2013\u2014]\s+[^-|\u2013\u2014]{2,40}$/, "")
    .trim();
  if (withoutSite.length >= 10) cleaned = withoutSite;
  return cleaned.replace(/\s+/g, " ").trim();
}

export function isBlockedSource(url: string): boolean {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    return BLOCKED_HOSTS.some((h) => host === h || host.endsWith("." + h));
  } catch {
    return true;
  }
}

export function isRecipePageCandidate(url: string, title: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (BLOCKED_HOSTS.some((h) => host === h || host.endsWith("." + h))) return false;
  if (COLLECTION_PATH.test(parsed.pathname.toLowerCase())) return false;

  const cleaned = cleanRecipeTitle(title);
  if (/\brecipes\b/i.test(cleaned)) return false;
  if (LISTICLE_TITLE.test(cleaned)) return false;

  return true;
}
