/** AdSense publisher IDs look like ca-pub- followed by 16 digits. */
export const PUBLISHER_ID_RE = /^ca-pub-\d{16}$/;

/** Google's certification authority ID for AdSense, fixed for every seller. */
const GOOGLE_TAG_ID = "f08c47fec0942fa0";

export const isValidPublisherId = (
  id: string | null | undefined,
): id is string => Boolean(id && PUBLISHER_ID_RE.test(id));

/** "ca-pub-1234…" → "pub-1234…" (ads.txt uses the ID without "ca-"). */
export const toAdsTxtPublisher = (id: string) => id.replace(/^ca-/, "");

/**
 * The ads.txt body for a publisher ID, or null when no valid ID is set
 * (the route then answers 404 rather than serving an empty file).
 */
export function buildAdsTxt(
  publisherId: string | null | undefined,
): string | null {
  if (!isValidPublisherId(publisherId)) return null;
  return `google.com, ${toAdsTxtPublisher(publisherId)}, DIRECT, ${GOOGLE_TAG_ID}\n`;
}

/** Whether an ads.txt body authorises this publisher ID (case-insensitive). */
export function adsTxtHasPublisher(body: string, publisherId: string): boolean {
  const pub = toAdsTxtPublisher(publisherId).toLowerCase();
  return body
    .split(/\r?\n/)
    .map((l) => l.split("#")[0].trim().toLowerCase())
    .some((l) => {
      const [domain, account, rel] = l.split(",").map((x) => x.trim());
      return domain === "google.com" && account === pub && rel === "direct";
    });
}

export const adsenseScriptSrc = (publisherId: string) =>
  `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`;
