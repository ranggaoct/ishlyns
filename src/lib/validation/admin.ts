import { z } from "zod";
import { HEADING_FONTS, HEX_RE, brandTokens } from "@/lib/brand/color";
import { countWords, slugify } from "@/lib/content/doc";
import type { TiptapDoc } from "@/lib/db/schema";

/**
 * Admin form schemas. Shared by the client (inline errors before a round
 * trip) and the server actions (the real check). Errors are keyed by a
 * dotted field path, e.g. "name.id" or "images.0.alt.en".
 */

export type FieldErrors = Record<string, string>;
export type Intent = "draft" | "publish";

const i18n = (max: number) => z.object({ id: str(max), en: str(max) });
export type I18nInput = { id: string; en: string };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PRICE_RE = /^\d{1,12}(\.\d{1,2})?$/;

function isHttpsUrl(value: string) {
  if (!value.startsWith("https://")) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function zodErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}

type Result<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

// ── Tiptap helpers ─────────────────────────────────────────────────────
const docSchema = z
  .object({ type: z.literal("doc"), content: z.array(z.unknown()).optional() })
  .nullable();

type DocNode = { type?: string; attrs?: { alt?: unknown }; content?: unknown };

/** True when the English version has any content. */
export function articleHasEnglish(en: ArticleLocaleInput) {
  return Boolean(en.title || en.dek || docHasContent(en.body ?? null));
}

/** Images in a document that have no alt text. */
export function imagesMissingAlt(doc: TiptapDoc | null | undefined): number {
  let missing = 0;
  const walk = (node: DocNode) => {
    if (node.type === "image") {
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
      if (!alt.trim()) missing++;
    }
    if (Array.isArray(node.content)) node.content.forEach(walk);
  };
  if (doc) walk(doc as DocNode);
  return missing;
}

function docHasContent(doc: TiptapDoc | null | undefined) {
  return countWords(doc) > 0 || imagesMissingAlt(doc) > 0;
}

// ── Articles ───────────────────────────────────────────────────────────
const articleLocale = z.object({
  title: str(180),
  slug: str(90),
  dek: str(320),
  body: docSchema,
  coverAlt: str(200),
  seoTitle: str(70, "Keep SEO titles to 70 characters"),
  seoDesc: str(170),
});

export const articleSchema = z.object({
  id: z.uuid().optional(),
  intent: z.enum(["draft", "publish"]),
  content: z.object({ id: articleLocale, en: articleLocale }),
  categoryId: z.union([z.uuid(), z.literal("")]),
  tags: z.array(str(40).min(1)).max(12),
  author: str(80).min(1, "Add an author"),
  coverUrl: str(500),
  publishAt: str(40),
  relatedProductIds: z.array(z.uuid()).max(2, "Choose up to 2 products"),
  adsEnabled: z.boolean(),
});
export type ArticleInput = z.input<typeof articleSchema>;
export type ArticleLocaleInput = z.input<typeof articleLocale>;

function str(max: number, message?: string) {
  return z
    .string()
    .trim()
    .max(max, message ?? `Keep this under ${max} characters`);
}

export function emptyArticleLocale(): ArticleLocaleInput {
  return {
    title: "",
    slug: "",
    dek: "",
    body: null,
    coverAlt: "",
    seoTitle: "",
    seoDesc: "",
  };
}

export function validateArticle(
  input: unknown,
): Result<z.output<typeof articleSchema> & { publishDate: Date | null }> {
  const parsed = articleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error) };
  const a = parsed.data;
  const errors: FieldErrors = {};

  // Slugs default from the title.
  const { id: ci, en: ce } = a.content;
  for (const key of ["id", "en"] as const) {
    const l = a.content[key];
    if (!l.slug && l.title) l.slug = slugify(l.title);
    if (l.slug && !SLUG_RE.test(l.slug))
      errors[`content.${key}.slug`] =
        "Use lowercase letters, numbers and hyphens";
  }

  if (!ci.title) errors["content.id.title"] = "Add the Indonesian title";

  const enStarted = Boolean(ce.title || ce.dek || docHasContent(ce.body));

  let publishDate: Date | null = null;
  if (a.publishAt) {
    const d = new Date(a.publishAt);
    if (Number.isNaN(d.getTime())) errors.publishAt = "Enter a valid date";
    else publishDate = d;
  }

  if (a.intent === "publish") {
    if (!docHasContent(ci.body))
      errors["content.id.body"] = "Write the Indonesian article";
    if (enStarted) {
      if (!ce.title) errors["content.en.title"] = "Add the English title";
      if (!docHasContent(ce.body))
        errors["content.en.body"] =
          "Write the English article, or clear English";
    }
    // Alt text is required before anything is published.
    for (const key of ["id", "en"] as const) {
      if (key === "en" && !enStarted) continue;
      const missing = imagesMissingAlt(a.content[key].body);
      if (missing)
        errors[`content.${key}.body`] ??=
          `${missing} image${missing > 1 ? "s need" : " needs"} alt text`;
      if (a.coverUrl && !a.content[key].coverAlt)
        errors[`content.${key}.coverAlt`] = "Describe the cover image";
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { ...a, publishDate } };
}

// ── Products ───────────────────────────────────────────────────────────
export const PRODUCT_TYPES = ["template", "app", "ebook", "saas"] as const;
export const PLATFORMS = [
  "lynk",
  "gumroad",
  "whop",
  "affiliate",
  "other",
] as const;

const tierSchema = z.object({
  name: i18n(60),
  price: str(16),
  period: i18n(30),
  featuresId: str(2000),
  featuresEn: str(2000),
  recommended: z.boolean(),
  checkoutUrl: str(500),
});
export type TierInput = z.input<typeof tierSchema>;

export const productSchema = z.object({
  id: z.uuid().optional(),
  intent: z.enum(["draft", "publish"]),
  type: z.enum(PRODUCT_TYPES),
  slug: str(90),
  name: i18n(120),
  desc: i18n(240),
  price: str(16),
  currency: z.enum(["IDR", "USD"]),
  platform: z.enum(PLATFORMS),
  checkoutUrl: str(500),
  isAffiliate: z.boolean(),
  images: z
    .array(z.object({ url: str(500).min(1), alt: i18n(200) }))
    .max(8, "Up to 8 images"),
  included: z.array(i18n(160)).max(20),
  features: z.array(z.object({ title: i18n(80), body: i18n(300) })).max(12),
  faq: z.array(z.object({ q: i18n(200), a: i18n(1000) })).max(20),
  testimonials: z
    .array(z.object({ quote: i18n(400), author: str(80), role: str(80) }))
    .max(10),
  tiers: z.array(tierSchema).max(4),
  demoUrl: str(500),
  languages: z.array(z.enum(["id", "en"])).min(1, "Pick at least one language"),
  publishAt: str(40),
});
export type ProductInput = z.input<typeof productSchema>;

export function validateProduct(
  input: unknown,
): Result<z.output<typeof productSchema> & { publishDate: Date | null }> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error) };
  const p = parsed.data;
  const errors: FieldErrors = {};
  const publish = p.intent === "publish";

  if (!p.name.id) errors["name.id"] = "Add the Indonesian name";
  if (!p.slug && p.name.id) p.slug = slugify(p.name.id);
  if (p.slug && !SLUG_RE.test(p.slug))
    errors.slug = "Use lowercase letters, numbers and hyphens";

  if (p.price && !PRICE_RE.test(p.price))
    errors.price = "Numbers only, e.g. 79000";
  else if (publish && !p.price) errors.price = "Add a price (0 for free)";

  if (p.checkoutUrl && !isHttpsUrl(p.checkoutUrl))
    errors.checkoutUrl = "Must be a full https:// link";
  else if (publish && !p.checkoutUrl)
    errors.checkoutUrl = "Add the checkout link";

  if (p.demoUrl && !isHttpsUrl(p.demoUrl))
    errors.demoUrl = "Must be a full https:// link";

  if (p.platform === "affiliate") p.isAffiliate = true;

  p.tiers.forEach((t, i) => {
    if (t.price && !PRICE_RE.test(t.price))
      errors[`tiers.${i}.price`] = "Numbers only";
    if (t.checkoutUrl && !isHttpsUrl(t.checkoutUrl))
      errors[`tiers.${i}.checkoutUrl`] = "Must be a full https:// link";
    if (publish) {
      if (!t.name.id) errors[`tiers.${i}.name.id`] = "Name this tier";
      if (!t.price) errors[`tiers.${i}.price`] ??= "Add a price";
    }
  });
  if (publish && p.type === "saas" && p.tiers.length === 0)
    errors.tiers = "Add at least one pricing tier";

  if (publish) {
    p.images.forEach((img, i) => {
      if (!img.alt.id) errors[`images.${i}.alt.id`] = "Describe this image";
      if (p.languages.includes("en") && p.name.en && !img.alt.en)
        errors[`images.${i}.alt.en`] = "Describe this image in English";
    });
  }

  let publishDate: Date | null = null;
  if (p.publishAt) {
    const d = new Date(p.publishAt);
    if (Number.isNaN(d.getTime())) errors.publishAt = "Enter a valid date";
    else publishDate = d;
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { ...p, publishDate } };
}

/** "line one\nline two" in two languages → I18nText[] (paired by line). */
export function linesToI18n(idText: string, enText: string) {
  const ids = idText.split("\n").map((s) => s.trim());
  const ens = enText.split("\n").map((s) => s.trim());
  const out: { id: string; en: string | null }[] = [];
  for (let i = 0; i < Math.max(ids.length, ens.length); i++) {
    const id = ids[i] ?? "";
    const en = ens[i] || null;
    if (id || en) out.push({ id: id || en || "", en });
  }
  return out;
}

// ── CMS pages ──────────────────────────────────────────────────────────
export const pageSchema = z.object({
  key: z.string().min(1).max(40),
  intent: z.enum(["draft", "publish"]),
  title: i18n(120),
  bodyId: docSchema,
  bodyEn: docSchema,
});
export type PageInput = z.input<typeof pageSchema>;

export function validatePage(
  input: unknown,
): Result<z.output<typeof pageSchema>> {
  const parsed = pageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error) };
  const p = parsed.data;
  const errors: FieldErrors = {};
  if (!p.title.id) errors["title.id"] = "Add the Indonesian title";
  const enStarted = Boolean(p.title.en || docHasContent(p.bodyEn));
  if (p.intent === "publish") {
    if (!docHasContent(p.bodyId)) errors.bodyId = "Write the Indonesian page";
    if (enStarted && !p.title.en) errors["title.en"] = "Add the English title";
    if (enStarted && !docHasContent(p.bodyEn))
      errors.bodyEn = "Write the English page, or clear English";
    const missingId = imagesMissingAlt(p.bodyId);
    const missingEn = imagesMissingAlt(p.bodyEn);
    if (missingId) errors.bodyId ??= "Every image needs alt text";
    if (missingEn) errors.bodyEn ??= "Every image needs alt text";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: p };
}

// ── Settings ───────────────────────────────────────────────────────────
export const SOCIALS = [
  "instagram",
  "tiktok",
  "youtube",
  "x",
  "linkedin",
  "facebook",
  "github",
] as const;

export const settingsSchema = z.object({
  siteName: str(60).min(1, "Add a site name"),
  tagline: i18n(160),
  logoUrl: str(500),
  brandHex: z.string().regex(HEX_RE, "Use a hex colour like #5B4BFF"),
  headingFont: z.enum(
    Object.keys(HEADING_FONTS) as [keyof typeof HEADING_FONTS],
  ),
  defaultTheme: z.enum(["system", "light", "dark"]),
  defaultLocale: z.enum(["detect", "id", "en"]),
  socials: z.object(
    Object.fromEntries(SOCIALS.map((k) => [k, str(300)])) as Record<
      (typeof SOCIALS)[number],
      ReturnType<typeof str>
    >,
  ),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid email")]),
  ga4Id: z.union([
    z.literal(""),
    z.string().regex(/^G-[A-Z0-9]{4,16}$/, "GA4 IDs look like G-XXXXXXXXXX"),
  ]),
  searchConsoleTag: str(400),
});
export type SettingsInput = z.input<typeof settingsSchema>;

/** Accepts either the bare token or the whole <meta> tag Google shows. */
export function searchConsoleToken(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const meta = /content=["']([^"']+)["']/.exec(v);
  const token = meta ? meta[1] : v;
  return /^[A-Za-z0-9_-]{10,100}$/.test(token) ? token : null;
}

export function validateSettings(
  input: unknown,
): Result<z.output<typeof settingsSchema>> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodErrors(parsed.error) };
  const s = parsed.data;
  const errors: FieldErrors = {};
  if (!brandTokens(s.brandHex).passes)
    errors.brandHex =
      "White text on this colour is below 4.5:1. Pick a darker shade.";
  for (const key of SOCIALS) {
    const url = s.socials[key];
    if (url && !isHttpsUrl(url))
      errors[`socials.${key}`] = "Use an https:// link";
  }
  if (
    s.logoUrl &&
    !(s.logoUrl.startsWith("https://") || s.logoUrl.startsWith("/"))
  )
    errors.logoUrl = "Upload the logo again";
  if (s.searchConsoleTag && !searchConsoleToken(s.searchConsoleTag))
    errors.searchConsoleTag = "Paste the meta tag or its content value";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: s };
}
