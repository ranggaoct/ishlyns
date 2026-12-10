"use server";

import { and, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { PUBLISHER_ID_RE } from "@/lib/adsense/ads-txt";
import { assertAdmin } from "@/lib/auth/guard";
import { db, schema } from "@/lib/db/client";
import { tags } from "@/lib/db/tags";
import { runReadinessChecks } from "@/lib/readiness/run";
import { siteUrl } from "@/lib/site";
import type { FieldErrors } from "@/lib/validation/admin";

type Result =
  { ok: true; message?: string } | { ok: false; errors: FieldErrors };

const UNAUTHORIZED: Result = {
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

/**
 * The origin to check. Production checks the public site URL; local
 * development checks the server that handled this request.
 */
async function checkOrigin() {
  if (process.env.NODE_ENV === "production") return siteUrl;
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
}

// ── Ad slots ─────────────────────────────────────────────────────────
const PAGE_TYPES = ["home", "article", "product", "category"] as const;
const AD_UNIT_RE = /^\d{6,20}$/;

const slotsSchema = z.object({
  pageType: z.enum(PAGE_TYPES),
  slots: z
    .array(
      z.object({
        id: z.string().uuid(),
        enabled: z.boolean(),
        adUnitId: z.string().trim().max(20),
      }),
    )
    .max(20),
});

/**
 * Saves the on/off state and ad unit IDs of existing slots. Slots can't be
 * created or moved here: positions live in code, so forbidden placements
 * are impossible.
 */
export async function saveAdSlots(input: unknown): Promise<Result> {
  if (!(await authorised())) return UNAUTHORIZED;
  const parsed = slotsSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, errors: { _form: "Invalid slot data." } };
  const { pageType, slots } = parsed.data;

  const errors: FieldErrors = {};
  slots.forEach((s) => {
    if (s.adUnitId && !AD_UNIT_RE.test(s.adUnitId))
      errors[`${s.id}.adUnitId`] =
        "Ad unit IDs are numbers only (data-ad-slot)";
  });
  if (Object.keys(errors).length) return { ok: false, errors };

  await db.transaction(async (tx) => {
    for (const s of slots) {
      await tx
        .update(schema.adSlots)
        .set({ enabled: s.enabled, adUnitId: s.adUnitId || null })
        .where(
          and(
            eq(schema.adSlots.id, s.id),
            eq(schema.adSlots.pageType, pageType),
          ),
        );
    }
  });
  updateTag(tags.adSlots);
  return { ok: true };
}

// ── AdSense account settings ─────────────────────────────────────────
const accountSchema = z.object({
  publisherId: z.string().trim().max(40),
  adsenseStatus: z.enum(["not_applied", "pending", "approved", "rejected"]),
  cmpEnabled: z.boolean(),
});

export async function saveAdsenseAccount(input: unknown): Promise<Result> {
  if (!(await authorised())) return UNAUTHORIZED;
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, errors: { _form: "Invalid settings." } };
  const { publisherId, adsenseStatus, cmpEnabled } = parsed.data;
  if (publisherId && !PUBLISHER_ID_RE.test(publisherId))
    return {
      ok: false,
      errors: {
        publisherId:
          "Use ca-pub- followed by 16 digits, e.g. ca-pub-1234567890123456",
      },
    };
  if (adsenseStatus === "approved" && !publisherId)
    return {
      ok: false,
      errors: {
        publisherId: "Add the publisher ID before marking AdSense approved",
      },
    };

  const values = {
    publisherId: publisherId || null,
    adsenseStatus,
    cmpEnabled,
  };
  await db
    .insert(schema.siteSettings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: schema.siteSettings.id, set: values });
  updateTag(tags.settings);
  // The form runs the checks next, as a separate request: cache tags
  // expire when this action ends, so checking here would see old pages.
  return { ok: true };
}

// ── Readiness ────────────────────────────────────────────────────────
export async function runReadinessNow(): Promise<Result> {
  if (!(await authorised())) return UNAUTHORIZED;
  await runReadinessChecks(await checkOrigin());
  updateTag(tags.readiness);
  return { ok: true, message: "Checks finished." };
}
