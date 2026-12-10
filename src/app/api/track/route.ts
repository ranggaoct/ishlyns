import { z } from "zod";
import { classifyReferrer } from "@/lib/analytics/classify";
import { recordEvent } from "@/lib/analytics/record";

const body = z.object({
  path: z.string().startsWith("/").max(2000),
  url: z.url().max(4000),
  referrer: z.string().max(2000).optional().default(""),
});

/** First-party page views from the browser (navigator.sendBeacon). */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { path, url, referrer } = parsed.data;
  const locale = /^\/(id|en)(\/|$)/.exec(path)?.[1] as "id" | "en" | undefined;
  if (!locale) return new Response(null, { status: 204 });
  await recordEvent(req.headers, {
    type: "page_view",
    path,
    locale,
    referrerSource: classifyReferrer(referrer, new URL(url)),
  });
  return new Response(null, { status: 204 });
}
