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

export const PAGE_LABELS: Record<PageKey, string> = {
  about: "About",
  contact: "Contact",
  privacy: "Privacy policy",
  terms: "Terms of use",
  disclaimer: "Disclaimer",
  "affiliate-disclosure": "Affiliate disclosure",
};
