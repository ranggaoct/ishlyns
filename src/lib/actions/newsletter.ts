"use server";

import { headers } from "next/headers";
import { db, schema } from "@/lib/db/client";
import { recordEvent } from "@/lib/analytics/record";
import { rateLimit } from "@/lib/rate-limit";
import {
  newsletterSchema,
  type NewsletterState,
} from "@/lib/validation/newsletter";

export async function subscribe(
  _prev: NewsletterState,
  form: FormData,
): Promise<NewsletterState> {
  const parsed = newsletterSchema.safeParse({
    email: form.get("email"),
    consent: form.get("consent"),
    locale: form.get("locale"),
    website: form.get("website") ?? "",
  });
  if (!parsed.success) {
    const consentIssue = parsed.error.issues.some(
      (i) => i.path[0] === "consent",
    );
    const bot = parsed.error.issues.some((i) => i.path[0] === "website");
    // Pretend success to bots so they don't retry.
    if (bot) return { status: "success" };
    return {
      status: "error",
      message: consentIssue ? "consentRequired" : "invalid",
    };
  }

  const h = await headers();
  const limit = await rateLimit("newsletter", h, {
    limit: 5,
    windowSeconds: 600,
  });
  if (!limit.ok) return { status: "error", message: "rateLimited" };

  try {
    const inserted = await db
      .insert(schema.subscribers)
      .values({
        email: parsed.data.email,
        locale: parsed.data.locale,
        consent: true,
      })
      .onConflictDoNothing()
      .returning({ id: schema.subscribers.id });
    if (!inserted.length) return { status: "already" };
    await recordEvent(h, {
      type: "newsletter_signup",
      path: new URL(h.get("referer") ?? "http://x/").pathname,
      locale: parsed.data.locale,
    });
    return { status: "success" };
  } catch (err) {
    console.error("[newsletter]", err);
    return { status: "error", message: "error" };
  }
}
