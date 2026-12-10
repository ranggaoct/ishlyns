import { buildAdsTxt } from "@/lib/adsense/ads-txt";
import { getSettings } from "@/lib/db/queries/settings";

/** ads.txt built from the publisher ID in settings; 404 until one is set. */
export async function GET() {
  const body = buildAdsTxt((await getSettings()).publisherId);
  if (!body) return new Response("Not found\n", { status: 404 });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
