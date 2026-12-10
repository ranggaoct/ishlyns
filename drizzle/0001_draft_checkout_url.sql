ALTER TABLE "products" DROP CONSTRAINT "products_checkout_https";--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "checkout_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_live_has_checkout" CHECK ("products"."status" = 'draft' OR "products"."checkout_url" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_checkout_https" CHECK ("products"."checkout_url" IS NULL OR "products"."checkout_url" LIKE 'https://%');