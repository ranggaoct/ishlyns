"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { assertAdmin } from "@/lib/auth/guard";
import { countWords, renderDoc } from "@/lib/content/doc";
import { db, schema } from "@/lib/db/client";
import type { TiptapDoc } from "@/lib/db/schema";
import { tags } from "@/lib/db/tags";
import { isPageKey } from "@/lib/pages";
import {
  linesToI18n,
  searchConsoleToken,
  validateArticle,
  validatePage,
  validateProduct,
  validateSettings,
  type FieldErrors,
} from "@/lib/validation/admin";

/**
 * Admin writes. Every action re-checks the session (the proxy guard only
 * covers page requests), validates with Zod, writes, then expires the cache
 * tags so public pages show the change on their next request.
 */

export type SaveResult =
  | { ok: true; id: string; status: "draft" | "published" | "scheduled" }
  | { ok: false; errors: FieldErrors };

const UNAUTHORIZED: SaveResult = {
  ok: false,
  errors: { _form: "Your session expired. Sign in again." },
};

async function authorised() {
  try {
    await assertAdmin();
    return true;
  } catch {
    return false;
  }
}

/** Postgres unique violation → the constraint name. */
function uniqueViolation(err: unknown): string | null {
  const e = err as { code?: string; constraint?: string; cause?: unknown };
  const c = (e?.cause ?? e) as { code?: string; constraint?: string };
  return c?.code === "23505" ? (c.constraint ?? "unique") : null;
}

/** Stored media must come from our upload route. */
function isOurMedia(url: string) {
  return (
    /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(url) ||
    url.startsWith("/api/dev-uploads/")
  );
}

function publishState(intent: "draft" | "publish", date: Date | null) {
  if (intent === "draft")
    return { status: "draft" as const, publishedAt: date };
  const when = date ?? new Date();
  return {
    status:
      when.getTime() > Date.now()
        ? ("scheduled" as const)
        : ("published" as const),
    publishedAt: when,
  };
}

const nul = (s: string) => (s ? s : null);

// ── Articles ───────────────────────────────────────────────────────────
export async function saveArticle(input: unknown): Promise<SaveResult> {
  if (!(await authorised())) return UNAUTHORIZED;
  const v = validateArticle(input);
  if (!v.ok) return v;
  const a = v.data;
  if (a.coverUrl && !isOurMedia(a.coverUrl))
    return { ok: false, errors: { coverUrl: "Upload the cover again" } };

  const { id: ci, en: ce } = a.content;
  const hasEn = Boolean(
    ce.title && ce.body && countWords(ce.body as TiptapDoc),
  );
  const bodyId = (ci.body as TiptapDoc | null) ?? null;
  const bodyEn = hasEn ? ((ce.body as TiptapDoc | null) ?? null) : null;
  const state = publishState(a.intent, a.publishDate);

  const values = {
    slugId: ci.slug,
    slugEn: hasEn ? nul(ce.slug) : null,
    titleId: ci.title,
    titleEn: hasEn ? ce.title : nul(ce.title),
    dekId: nul(ci.dek),
    dekEn: nul(ce.dek),
    bodyJsonId: bodyId,
    bodyJsonEn: (ce.body as TiptapDoc | null) ?? null,
    bodyHtmlId: bodyId ? renderDoc(bodyId).html : null,
    // HTML only for a complete English version: it is what marks the
    // article as available in English on the public site.
    bodyHtmlEn: bodyEn ? renderDoc(bodyEn).html : null,
    wordCountId: countWords(bodyId),
    wordCountEn: countWords(bodyEn),
    categoryId: a.categoryId || null,
    tags: [...new Set(a.tags.map((t) => t.toLowerCase()))],
    author: a.author,
    coverBlobUrl: nul(a.coverUrl),
    coverAltId: nul(ci.coverAlt),
    coverAltEn: nul(ce.coverAlt),
    seoTitleId: nul(ci.seoTitle),
    seoTitleEn: nul(ce.seoTitle),
    seoDescId: nul(ci.seoDesc),
    seoDescEn: nul(ce.seoDesc),
    relatedProductIds: a.relatedProductIds,
    adsEnabled: a.adsEnabled,
    ...state,
  };

  let id = a.id;
  try {
    if (id) {
      const updated = await db
        .update(schema.articles)
        .set(values)
        .where(eq(schema.articles.id, id))
        .returning({ id: schema.articles.id });
      if (!updated.length)
        return {
          ok: false,
          errors: { _form: "This article no longer exists." },
        };
    } else {
      const [row] = await db
        .insert(schema.articles)
        .values(values)
        .returning({ id: schema.articles.id });
      id = row.id;
    }
  } catch (err) {
    const c = uniqueViolation(err);
    if (c === "articles_slug_id_key")
      return {
        ok: false,
        errors: { "content.id.slug": "Another article uses this slug" },
      };
    if (c === "articles_slug_en_key")
      return {
        ok: false,
        errors: { "content.en.slug": "Another article uses this slug" },
      };
    console.error("[admin] saveArticle", err);
    return { ok: false, errors: { _form: "Could not save. Try again." } };
  }

  updateTag(tags.articles);
  updateTag(tags.article(id));
  return { ok: true, id, status: state.status };
}

export async function deleteArticle(id: string): Promise<{ ok: boolean }> {
  if (!(await authorised())) return { ok: false };
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false };
  await db.delete(schema.articles).where(eq(schema.articles.id, id));
  updateTag(tags.articles);
  updateTag(tags.article(id));
  return { ok: true };
}

// ── Products ───────────────────────────────────────────────────────────
export async function saveProduct(input: unknown): Promise<SaveResult> {
  if (!(await authorised())) return UNAUTHORIZED;
  const v = validateProduct(input);
  if (!v.ok) return v;
  const p = v.data;
  const badImage = p.images.findIndex((img) => !isOurMedia(img.url));
  if (badImage >= 0)
    return {
      ok: false,
      errors: { [`images.${badImage}.alt.id`]: "Upload this image again" },
    };

  const i18n = (t: { id: string; en: string }) => ({ id: t.id, en: nul(t.en) });
  const state = publishState(p.intent, p.publishDate);

  const values = {
    slug: p.slug,
    type: p.type,
    nameId: p.name.id,
    nameEn: nul(p.name.en),
    descId: nul(p.desc.id),
    descEn: nul(p.desc.en),
    price: p.price ? Number(p.price) : 0,
    currency: p.currency,
    images: p.images.map((i) => i.url),
    imageAlts: p.images.map((i) => i18n(i.alt)),
    includedItems: p.included.filter((x) => x.id || x.en).map(i18n),
    features: p.features
      .filter((f) => f.title.id || f.title.en)
      .map((f) => ({ title: i18n(f.title), body: i18n(f.body) })),
    faq: p.faq
      .filter((f) => f.q.id || f.q.en)
      .map((f) => ({ q: i18n(f.q), a: i18n(f.a) })),
    testimonials: p.testimonials
      .filter((t) => t.quote.id || t.quote.en)
      .map((t) => ({
        quote: i18n(t.quote),
        author: t.author,
        ...(t.role ? { role: t.role } : {}),
      })),
    tiers:
      p.type === "saas" && p.tiers.length
        ? p.tiers.map((t) => ({
            name: i18n(t.name),
            price: t.price ? Number(t.price) : 0,
            period: i18n(t.period),
            features: linesToI18n(t.featuresId, t.featuresEn),
            ...(t.recommended ? { recommended: true } : {}),
            checkoutUrl: nul(t.checkoutUrl),
          }))
        : null,
    demoUrl: nul(p.demoUrl),
    languages: p.languages,
    checkoutUrl: nul(p.checkoutUrl),
    platform: p.platform,
    isAffiliate: p.isAffiliate,
    ...state,
  };

  let id = p.id;
  try {
    if (id) {
      const updated = await db
        .update(schema.products)
        .set(values)
        .where(eq(schema.products.id, id))
        .returning({ id: schema.products.id });
      if (!updated.length)
        return {
          ok: false,
          errors: { _form: "This product no longer exists." },
        };
    } else {
      const [row] = await db
        .insert(schema.products)
        .values(values)
        .returning({ id: schema.products.id });
      id = row.id;
    }
  } catch (err) {
    if (uniqueViolation(err))
      return { ok: false, errors: { slug: "Another product uses this slug" } };
    console.error("[admin] saveProduct", err);
    return { ok: false, errors: { _form: "Could not save. Try again." } };
  }

  updateTag(tags.products);
  updateTag(tags.product(id));
  return { ok: true, id, status: state.status };
}

// ── CMS pages ──────────────────────────────────────────────────────────
export async function savePage(input: unknown): Promise<SaveResult> {
  if (!(await authorised())) return UNAUTHORIZED;
  const v = validatePage(input);
  if (!v.ok) return v;
  const p = v.data;
  if (!isPageKey(p.key))
    return { ok: false, errors: { _form: "Unknown page." } };

  const bodyId = (p.bodyId as TiptapDoc | null) ?? null;
  const hasEn = Boolean(p.title.en && countWords(p.bodyEn as TiptapDoc | null));
  const bodyEn = hasEn ? (p.bodyEn as TiptapDoc) : null;
  const values = {
    key: p.key,
    titleId: p.title.id,
    titleEn: nul(p.title.en),
    bodyJsonId: bodyId,
    bodyJsonEn: (p.bodyEn as TiptapDoc | null) ?? null,
    bodyHtmlId: bodyId ? renderDoc(bodyId).html : null,
    bodyHtmlEn: bodyEn ? renderDoc(bodyEn).html : null,
    status:
      p.intent === "publish" ? ("published" as const) : ("draft" as const),
  };
  const [row] = await db
    .insert(schema.pages)
    .values(values)
    .onConflictDoUpdate({ target: schema.pages.key, set: values })
    .returning({ id: schema.pages.id });

  updateTag(tags.pages);
  updateTag(tags.page(p.key));
  return { ok: true, id: row.id, status: values.status };
}

// ── Settings ───────────────────────────────────────────────────────────
export async function saveSettings(
  input: unknown,
): Promise<{ ok: true } | { ok: false; errors: FieldErrors }> {
  if (!(await authorised()))
    return UNAUTHORIZED as { ok: false; errors: FieldErrors };
  const v = validateSettings(input);
  if (!v.ok) return v;
  const s = v.data;
  if (s.logoUrl && !isOurMedia(s.logoUrl))
    return { ok: false, errors: { logoUrl: "Upload the logo again" } };

  const socials = Object.fromEntries(
    Object.entries(s.socials).filter(([, url]) => url),
  );
  const values = {
    siteName: s.siteName,
    taglineId: nul(s.tagline.id),
    taglineEn: nul(s.tagline.en),
    logoBlobUrl: nul(s.logoUrl),
    brandHex: s.brandHex.toUpperCase(),
    headingFont: s.headingFont,
    defaultTheme: s.defaultTheme,
    defaultLocale: s.defaultLocale,
    socials,
    contactEmail: nul(s.contactEmail),
    ga4Id: nul(s.ga4Id),
    searchConsoleTag: searchConsoleToken(s.searchConsoleTag),
  };
  await db
    .insert(schema.siteSettings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: schema.siteSettings.id, set: values });

  updateTag(tags.settings);
  return { ok: true };
}
