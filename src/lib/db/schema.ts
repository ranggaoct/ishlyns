import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ── Enums ──────────────────────────────────────────────────────────────
export const publishStatus = pgEnum("publish_status", [
  "draft",
  "scheduled",
  "published",
]);
export const productType = pgEnum("product_type", [
  "template",
  "app",
  "ebook",
  "saas",
]);
export const currency = pgEnum("currency", ["IDR", "USD"]);
export const checkoutPlatform = pgEnum("checkout_platform", [
  "lynk",
  "gumroad",
  "whop",
  "affiliate",
  "other",
]);
export const pageType = pgEnum("page_type", [
  "home",
  "article",
  "product",
  "category",
]);
export const themeChoice = pgEnum("theme_choice", ["system", "light", "dark"]);
export const localeChoice = pgEnum("locale_choice", ["detect", "id", "en"]);
export const adsenseStatus = pgEnum("adsense_status", [
  "not_applied",
  "pending",
  "approved",
  "rejected",
]);
export const checkKind = pgEnum("check_kind", ["blocking", "warning"]);
export const checkStatus = pgEnum("check_status", ["pass", "warning", "fail"]);
export const eventType = pgEnum("event_type", [
  "page_view",
  "product_click",
  "newsletter_signup",
  // Visible time on one page, sent when the visitor leaves it.
  "engagement",
]);
export const deviceType = pgEnum("device_type", [
  "mobile",
  "desktop",
  "tablet",
]);
export const referrerSource = pgEnum("referrer_source", [
  "organic",
  "social",
  "direct",
  "newsletter",
  "referral",
]);
export const siteLocale = pgEnum("site_locale", ["id", "en"]);

// ── JSON shapes ────────────────────────────────────────────────────────
/** A string in both languages; EN is optional. */
export type I18nText = { id: string; en?: string | null };
export type FaqItem = { q: I18nText; a: I18nText };
export type FeatureItem = { title: I18nText; body: I18nText };
export type SaasTier = {
  name: I18nText;
  price: number;
  period: I18nText;
  features: I18nText[];
  recommended?: boolean;
  checkoutUrl?: string | null;
};
export type Testimonial = { quote: I18nText; author: string; role?: string };
export type Socials = Partial<
  Record<
    | "instagram"
    | "tiktok"
    | "youtube"
    | "x"
    | "linkedin"
    | "facebook"
    | "github",
    string
  >
>;
/** Tiptap document JSON. */
export type TiptapDoc = { type: "doc"; content?: unknown[] };

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

// ── Content ────────────────────────────────────────────────────────────
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameId: text("name_id").notNull(),
  nameEn: text("name_en"),
  descriptionId: text("description_id"),
  descriptionEn: text("description_en"),
});

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slugId: text("slug_id").notNull(),
    slugEn: text("slug_en"),
    titleId: text("title_id").notNull(),
    titleEn: text("title_en"),
    dekId: text("dek_id"),
    dekEn: text("dek_en"),
    bodyJsonId: jsonb("body_json_id").$type<TiptapDoc>(),
    bodyJsonEn: jsonb("body_json_en").$type<TiptapDoc>(),
    bodyHtmlId: text("body_html_id"),
    bodyHtmlEn: text("body_html_en"),
    wordCountId: integer("word_count_id").notNull().default(0),
    wordCountEn: integer("word_count_en").notNull().default(0),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    author: text("author").notNull().default("Rangkai"),
    coverBlobUrl: text("cover_blob_url"),
    coverAltId: text("cover_alt_id"),
    coverAltEn: text("cover_alt_en"),
    status: publishStatus("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    seoTitleId: text("seo_title_id"),
    seoTitleEn: text("seo_title_en"),
    seoDescId: text("seo_desc_id"),
    seoDescEn: text("seo_desc_en"),
    relatedProductIds: uuid("related_product_ids")
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    adsEnabled: boolean("ads_enabled").notNull().default(true),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("articles_slug_id_key").on(t.slugId),
    uniqueIndex("articles_slug_en_key").on(t.slugEn),
    index("articles_status_published_idx").on(t.status, t.publishedAt),
    index("articles_category_idx").on(t.categoryId),
    index("articles_tags_idx").using("gin", t.tags),
  ],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    type: productType("type").notNull(),
    nameId: text("name_id").notNull(),
    nameEn: text("name_en"),
    descId: text("desc_id"),
    descEn: text("desc_en"),
    price: numeric("price", { precision: 14, scale: 2, mode: "number" })
      .notNull()
      .default(0),
    currency: currency("currency").notNull().default("IDR"),
    images: text("images")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    imageAlts: jsonb("image_alts").$type<I18nText[]>().notNull().default([]),
    includedItems: jsonb("included_items")
      .$type<I18nText[]>()
      .notNull()
      .default([]),
    features: jsonb("features").$type<FeatureItem[]>().notNull().default([]),
    faq: jsonb("faq").$type<FaqItem[]>().notNull().default([]),
    testimonials: jsonb("testimonials")
      .$type<Testimonial[]>()
      .notNull()
      .default([]),
    tiers: jsonb("tiers").$type<SaasTier[]>(),
    demoUrl: text("demo_url"),
    languages: siteLocale("languages")
      .array()
      .notNull()
      .default(sql`'{id}'::site_locale[]`),
    // Null only while a draft; publishing requires an https:// URL.
    checkoutUrl: text("checkout_url"),
    platform: checkoutPlatform("platform").notNull().default("lynk"),
    isAffiliate: boolean("is_affiliate").notNull().default(false),
    status: publishStatus("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("products_status_published_idx").on(t.status, t.publishedAt),
    index("products_type_idx").on(t.type),
    check(
      "products_checkout_https",
      sql`${t.checkoutUrl} IS NULL OR ${t.checkoutUrl} LIKE 'https://%'`,
    ),
    check(
      "products_live_has_checkout",
      sql`${t.status} = 'draft' OR ${t.checkoutUrl} IS NOT NULL`,
    ),
    check("products_price_nonneg", sql`${t.price} >= 0`),
  ],
);

/** About, contact and legal pages. `key` is the URL segment. */
export const pages = pgTable("pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  titleId: text("title_id").notNull(),
  titleEn: text("title_en"),
  bodyJsonId: jsonb("body_json_id").$type<TiptapDoc>(),
  bodyJsonEn: jsonb("body_json_en").$type<TiptapDoc>(),
  bodyHtmlId: text("body_html_id"),
  bodyHtmlEn: text("body_html_en"),
  status: publishStatus("status").notNull().default("draft"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

// ── Ads and settings ───────────────────────────────────────────────────
export const adSlots = pgTable(
  "ad_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    pageType: pageType("page_type").notNull(),
    positionKey: text("position_key").notNull(),
    label: text("label").notNull(),
    reservedSize: text("reserved_size").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    adUnitId: text("ad_unit_id"),
  },
  (t) => [uniqueIndex("ad_slots_position_key").on(t.pageType, t.positionKey)],
);

/** Single-row table: id is always 1. */
export const siteSettings = pgTable(
  "site_settings",
  {
    id: smallint("id").primaryKey().default(1),
    siteName: text("site_name").notNull().default("Rangkai"),
    taglineId: text("tagline_id"),
    taglineEn: text("tagline_en"),
    logoBlobUrl: text("logo_blob_url"),
    brandHex: text("brand_hex").notNull().default("#5B4BFF"),
    headingFont: text("heading_font").notNull().default("geist"),
    defaultTheme: themeChoice("default_theme").notNull().default("system"),
    defaultLocale: localeChoice("default_locale").notNull().default("detect"),
    socials: jsonb("socials").$type<Socials>().notNull().default({}),
    contactEmail: text("contact_email"),
    publisherId: text("publisher_id"),
    ga4Id: text("ga4_id"),
    searchConsoleTag: text("search_console_tag"),
    cmpEnabled: boolean("cmp_enabled").notNull().default(true),
    adsenseStatus: adsenseStatus("adsense_status")
      .notNull()
      .default("not_applied"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("site_settings_singleton", sql`${t.id} = 1`),
    check("site_settings_brand_hex", sql`${t.brandHex} ~ '^#[0-9A-Fa-f]{6}$'`),
    check(
      "site_settings_publisher_id",
      sql`${t.publisherId} IS NULL OR ${t.publisherId} ~ '^ca-pub-[0-9]{16}$'`,
    ),
  ],
);

export const readinessChecks = pgTable("readiness_checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  checkKey: text("check_key").notNull().unique(),
  kind: checkKind("kind").notNull(),
  status: checkStatus("status").notNull(),
  detail: text("detail").notNull().default(""),
  fixUrl: text("fix_url"),
  /** Raw numbers behind a check (e.g. the latest LCP/CLS measurement). */
  measurement: jsonb("measurement").$type<Record<string, unknown>>(),
  checkedAt: timestamp("checked_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ── Analytics and audience ─────────────────────────────────────────────
/**
 * First-party events. Never stores IP addresses, user agents or anything
 * that identifies a person. `visitorHash` is a SHA-256 of a salt that
 * rotates daily, so it can count unique visitors for one day only and
 * cannot be linked across days or reversed.
 */
export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: eventType("type").notNull(),
    path: text("path").notNull(),
    locale: siteLocale("locale"),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    articleId: uuid("article_id").references(() => articles.id, {
      onDelete: "set null",
    }),
    referrerSource: referrerSource("referrer_source")
      .notNull()
      .default("direct"),
    device: deviceType("device").notNull().default("desktop"),
    visitorHash: text("visitor_hash"),
    /** engagement events only: milliseconds the page was visible. */
    engagedMs: integer("engaged_ms"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("events_type_created_idx").on(t.type, t.createdAt),
    index("events_product_idx").on(t.productId, t.createdAt),
    index("events_article_idx").on(t.articleId, t.createdAt),
  ],
);

export const subscribers = pgTable("subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  locale: siteLocale("locale").notNull().default("id"),
  consent: boolean("consent").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

/**
 * Fixed-window rate limiting for public forms. `keyHash` is a SHA-256 of
 * the client IP plus a daily salt; rows older than an hour are deleted.
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    bucket: text("bucket").notNull(),
    keyHash: text("key_hash").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.bucket, t.keyHash, t.windowStart] }),
    index("rate_limits_window_idx").on(t.windowStart),
  ],
);

// ── Inferred types ─────────────────────────────────────────────────────
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Page = typeof pages.$inferSelect;
export type AdSlot = typeof adSlots.$inferSelect;
export type SiteSettings = typeof siteSettings.$inferSelect;
export type ReadinessCheck = typeof readinessChecks.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type Subscriber = typeof subscribers.$inferSelect;
