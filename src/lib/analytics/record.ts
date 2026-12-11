import "server-only";
import { db, schema } from "@/lib/db/client";
import { anonymousHash, clientIp } from "@/lib/hash";
import {
  classifyDevice,
  cleanPath,
  isBot,
  type ReferrerSource,
} from "./classify";

type EventInput = {
  type: "page_view" | "product_click" | "newsletter_signup" | "engagement";
  engagedMs?: number | null;
  path: string;
  locale?: "id" | "en" | null;
  productId?: string | null;
  articleId?: string | null;
  referrerSource?: ReferrerSource;
};

/** Records one event. Returns false when skipped (bots). Never throws. */
export async function recordEvent(headers: Headers, input: EventInput) {
  const ua = headers.get("user-agent");
  if (isBot(ua)) return false;
  try {
    await db.insert(schema.events).values({
      type: input.type,
      path: cleanPath(input.path),
      locale: input.locale ?? null,
      productId: input.productId ?? null,
      articleId: input.articleId ?? null,
      referrerSource: input.referrerSource ?? "direct",
      engagedMs: input.engagedMs ?? null,
      device: classifyDevice(ua),
      visitorHash: anonymousHash("v", clientIp(headers), ua ?? ""),
    });
    return true;
  } catch (err) {
    console.error("[analytics] failed to record event", err);
    return false;
  }
}
