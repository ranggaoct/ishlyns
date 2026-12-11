ALTER TYPE "public"."event_type" ADD VALUE 'engagement';--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "engaged_ms" integer;