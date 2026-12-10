/** CMS page keys served at /[locale]/<key>. */
export const PAGE_KEYS = [
  "about",
  "contact",
  "privacy",
  "terms",
  "disclaimer",
  "affiliate-disclosure",
] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
export const isPageKey = (k: string): k is PageKey =>
  (PAGE_KEYS as readonly string[]).includes(k);
