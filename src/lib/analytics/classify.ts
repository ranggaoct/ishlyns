/** Pure helpers for first-party analytics; no personal data is kept. */

export type ReferrerSource =
  "organic" | "social" | "direct" | "newsletter" | "referral";
export type Device = "mobile" | "desktop" | "tablet";

const SEARCH =
  /(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave|naver)\./i;
const SOCIAL =
  /(^|\.)(facebook|fb|instagram|t|twitter|x|linkedin|lnkd|tiktok|youtube|youtu|pinterest|reddit|threads|whatsapp|wa|telegram|t\.me|line)\.(com|co|me|net|in|be)$/i;

export function classifyReferrer(
  referrer: string | null | undefined,
  pageUrl: URL,
): ReferrerSource {
  const utmSource = pageUrl.searchParams.get("utm_source") ?? "";
  const utmMedium = pageUrl.searchParams.get("utm_medium") ?? "";
  if (/newsletter|email/i.test(utmSource + " " + utmMedium))
    return "newsletter";
  if (!referrer) return "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (host === pageUrl.hostname.replace(/^www\./, "")) return "direct";
  if (SEARCH.test(host)) return "organic";
  if (SOCIAL.test(host) || host === "t.co" || host === "t.me") return "social";
  return "referral";
}

export function classifyDevice(userAgent: string | null | undefined): Device {
  const ua = userAgent ?? "";
  if (/iPad|Tablet|PlayBook|Silk|Kindle|(Android(?!.*Mobile))/i.test(ua))
    return "tablet";
  if (/Mobi|iPhone|iPod|Android.*Mobile|Opera Mini|IEMobile/i.test(ua))
    return "mobile";
  return "desktop";
}

export function isBot(userAgent: string | null | undefined) {
  return /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|headless|pingdom|uptime|monitor|curl|wget|python-requests|httpclient/i.test(
    userAgent ?? "",
  );
}

/** Strip query strings and normalise a site path for storage. */
export function cleanPath(path: string) {
  const p = path.split(/[?#]/)[0] || "/";
  return p.length > 300 ? p.slice(0, 300) : p;
}
