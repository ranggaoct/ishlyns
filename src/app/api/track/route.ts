import { z } from "zod";
import { classifyReferrer } from "@/lib/analytics/classify";
import { recordEvent } from "@/lib/analytics/record";

const MAX_ENGAGED_MS = 30 * 60 * 1000;

const body = z.object({
  path: z.string().startsWith("/").max(2000),
  url: z.url().max(4000),
  referrer: z.string().max(2000).optional().default(""),
  /** Present on engagement beacons: visible milliseconds on `path`. */
  engagedMs: z
    .number()
    .int()
    .min(0)
    .max(24 * 60 * 60 * 1000)
    .optional(),
});

/**
 * First-party page views and engaged time from the browser
 * (navigator.sendBeacon). Only the path, locale, device type and
 * referrer category are kept.
 */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { path, url, referrer, engagedMs } = parsed.data;
  const locale = /^\/(id|en)(\/|$)/.exec(path)?.[1] as "id" | "en" | undefined;
  if (!locale) return new Response(null, { status: 204 });

  if (engagedMs !== undefined) {
    if (engagedMs >= 1000)
      await recordEvent(req.headers, {
        type: "engagement",
        path,
        locale,
        engagedMs: Math.min(engagedMs, MAX_ENGAGED_MS),
      });
    return new Response(null, { status: 204 });
  }

  await recordEvent(req.headers, {
    type: "page_view",
    path,
    locale,
    referrerSource: classifyReferrer(referrer, new URL(url)),
  });
  return new Response(null, { status: 204 });
}
