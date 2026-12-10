import { z } from "zod";
import { recordEvent } from "@/lib/analytics/record";
import { getCheckoutTarget } from "@/lib/db/queries/products";

const uuid = z.uuid();

/**
 * Buy-button redirect: logs a product_click, then 302s to the checkout URL.
 * `from` is the page the click came from (for article → product CTR).
 */
export async function GET(
  req: Request,
  ctx: RouteContext<"/api/go/[productId]">,
) {
  const { productId } = await ctx.params;
  if (!uuid.safeParse(productId).success)
    return new Response("Not found", { status: 404 });

  const product = await getCheckoutTarget(productId);
  const live =
    product &&
    (product.status === "published" || product.status === "scheduled") &&
    product.publishedAt &&
    product.publishedAt <= new Date();
  const checkoutUrl = live ? product.checkoutUrl : null;
  if (!checkoutUrl?.startsWith("https://")) {
    return new Response("Not found", { status: 404 });
  }

  const url = new URL(req.url);
  // SaaS tiers may have their own checkout links (?tier=<index>).
  const tierIndex = Number.parseInt(url.searchParams.get("tier") ?? "", 10);
  const tierUrl = Number.isInteger(tierIndex)
    ? product.tiers?.[tierIndex]?.checkoutUrl
    : null;
  const destination = tierUrl?.startsWith("https://") ? tierUrl : checkoutUrl;
  const from = url.searchParams.get("from") ?? "";
  const fromPath = from.startsWith("/") ? from : "/";
  const locale = /^\/(id|en)(\/|$)/.exec(fromPath)?.[1] as
    "id" | "en" | undefined;

  await recordEvent(req.headers, {
    type: "product_click",
    path: fromPath,
    locale: locale ?? null,
    productId: product.id,
  });

  return new Response(null, {
    status: 302,
    headers: {
      Location: destination,
      "Cache-Control": "no-store",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
