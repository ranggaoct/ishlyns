CREATE TYPE "public"."adsense_status" AS ENUM('not_applied', 'pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."check_kind" AS ENUM('blocking', 'warning');--> statement-breakpoint
CREATE TYPE "public"."check_status" AS ENUM('pass', 'warning', 'fail');--> statement-breakpoint
CREATE TYPE "public"."checkout_platform" AS ENUM('lynk', 'gumroad', 'whop', 'affiliate', 'other');--> statement-breakpoint
CREATE TYPE "public"."currency" AS ENUM('IDR', 'USD');--> statement-breakpoint
CREATE TYPE "public"."device_type" AS ENUM('mobile', 'desktop', 'tablet');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('page_view', 'product_click', 'newsletter_signup');--> statement-breakpoint
CREATE TYPE "public"."locale_choice" AS ENUM('detect', 'id', 'en');--> statement-breakpoint
CREATE TYPE "public"."page_type" AS ENUM('home', 'article', 'product', 'category');--> statement-breakpoint
CREATE TYPE "public"."product_type" AS ENUM('template', 'app', 'ebook', 'saas');--> statement-breakpoint
CREATE TYPE "public"."publish_status" AS ENUM('draft', 'scheduled', 'published');--> statement-breakpoint
CREATE TYPE "public"."referrer_source" AS ENUM('organic', 'social', 'direct', 'newsletter', 'referral');--> statement-breakpoint
CREATE TYPE "public"."site_locale" AS ENUM('id', 'en');--> statement-breakpoint
CREATE TYPE "public"."theme_choice" AS ENUM('system', 'light', 'dark');--> statement-breakpoint
CREATE TABLE "ad_slots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_type" "page_type" NOT NULL,
	"position_key" text NOT NULL,
	"label" text NOT NULL,
	"reserved_size" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"ad_unit_id" text
);
--> statement-breakpoint
CREATE TABLE "articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug_id" text NOT NULL,
	"slug_en" text,
	"title_id" text NOT NULL,
	"title_en" text,
	"dek_id" text,
	"dek_en" text,
	"body_json_id" jsonb,
	"body_json_en" jsonb,
	"body_html_id" text,
	"body_html_en" text,
	"word_count_id" integer DEFAULT 0 NOT NULL,
	"word_count_en" integer DEFAULT 0 NOT NULL,
	"category_id" uuid,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"author" text DEFAULT 'Rangkai' NOT NULL,
	"cover_blob_url" text,
	"cover_alt_id" text,
	"cover_alt_en" text,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"seo_title_id" text,
	"seo_title_en" text,
	"seo_desc_id" text,
	"seo_desc_en" text,
	"related_product_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"ads_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name_id" text NOT NULL,
	"name_en" text,
	"description_id" text,
	"description_en" text,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "event_type" NOT NULL,
	"path" text NOT NULL,
	"locale" "site_locale",
	"product_id" uuid,
	"article_id" uuid,
	"referrer_source" "referrer_source" DEFAULT 'direct' NOT NULL,
	"device" "device_type" DEFAULT 'desktop' NOT NULL,
	"visitor_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"title_id" text NOT NULL,
	"title_en" text,
	"body_json_id" jsonb,
	"body_json_en" jsonb,
	"body_html_id" text,
	"body_html_en" text,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pages_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"type" "product_type" NOT NULL,
	"name_id" text NOT NULL,
	"name_en" text,
	"desc_id" text,
	"desc_en" text,
	"price" numeric(14, 2) DEFAULT 0 NOT NULL,
	"currency" "currency" DEFAULT 'IDR' NOT NULL,
	"images" text[] DEFAULT '{}'::text[] NOT NULL,
	"image_alts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"included_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"faq" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"testimonials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tiers" jsonb,
	"demo_url" text,
	"languages" "site_locale"[] DEFAULT '{id}'::site_locale[] NOT NULL,
	"checkout_url" text NOT NULL,
	"platform" "checkout_platform" DEFAULT 'lynk' NOT NULL,
	"is_affiliate" boolean DEFAULT false NOT NULL,
	"status" "publish_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug"),
	CONSTRAINT "products_checkout_https" CHECK ("products"."checkout_url" LIKE 'https://%'),
	CONSTRAINT "products_price_nonneg" CHECK ("products"."price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"bucket" text NOT NULL,
	"key_hash" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "rate_limits_bucket_key_hash_window_start_pk" PRIMARY KEY("bucket","key_hash","window_start")
);
--> statement-breakpoint
CREATE TABLE "readiness_checks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"check_key" text NOT NULL,
	"kind" "check_kind" NOT NULL,
	"status" "check_status" NOT NULL,
	"detail" text DEFAULT '' NOT NULL,
	"fix_url" text,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "readiness_checks_check_key_unique" UNIQUE("check_key")
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"site_name" text DEFAULT 'Rangkai' NOT NULL,
	"tagline_id" text,
	"tagline_en" text,
	"logo_blob_url" text,
	"brand_hex" text DEFAULT '#5B4BFF' NOT NULL,
	"heading_font" text DEFAULT 'geist' NOT NULL,
	"default_theme" "theme_choice" DEFAULT 'system' NOT NULL,
	"default_locale" "locale_choice" DEFAULT 'detect' NOT NULL,
	"socials" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"contact_email" text,
	"publisher_id" text,
	"ga4_id" text,
	"search_console_tag" text,
	"cmp_enabled" boolean DEFAULT true NOT NULL,
	"adsense_status" "adsense_status" DEFAULT 'not_applied' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "site_settings_singleton" CHECK ("site_settings"."id" = 1),
	CONSTRAINT "site_settings_brand_hex" CHECK ("site_settings"."brand_hex" ~ '^#[0-9A-Fa-f]{6}$'),
	CONSTRAINT "site_settings_publisher_id" CHECK ("site_settings"."publisher_id" IS NULL OR "site_settings"."publisher_id" ~ '^ca-pub-[0-9]{16}$')
);
--> statement-breakpoint
CREATE TABLE "subscribers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"locale" "site_locale" DEFAULT 'id' NOT NULL,
	"consent" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscribers_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ad_slots_position_key" ON "ad_slots" USING btree ("page_type","position_key");--> statement-breakpoint
CREATE UNIQUE INDEX "articles_slug_id_key" ON "articles" USING btree ("slug_id");--> statement-breakpoint
CREATE UNIQUE INDEX "articles_slug_en_key" ON "articles" USING btree ("slug_en");--> statement-breakpoint
CREATE INDEX "articles_status_published_idx" ON "articles" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "articles_category_idx" ON "articles" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "articles_tags_idx" ON "articles" USING gin ("tags");--> statement-breakpoint
CREATE INDEX "events_type_created_idx" ON "events" USING btree ("type","created_at");--> statement-breakpoint
CREATE INDEX "events_product_idx" ON "events" USING btree ("product_id","created_at");--> statement-breakpoint
CREATE INDEX "events_article_idx" ON "events" USING btree ("article_id","created_at");--> statement-breakpoint
CREATE INDEX "products_status_published_idx" ON "products" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "products_type_idx" ON "products" USING btree ("type");--> statement-breakpoint
CREATE INDEX "rate_limits_window_idx" ON "rate_limits" USING btree ("window_start");