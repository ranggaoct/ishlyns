/**
 * Locale-less paths linked from the header (PillNav) and footer. The
 * navigation readiness check verifies each one leads to a published page,
 * so keep this in step with those two components.
 */
export const SITE_NAV_PATHS = [
  "/guides",
  "/products",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/disclaimer",
  "/affiliate-disclosure",
] as const;
