import { revalidateTag } from "next/cache";
import { hasCronSecret } from "@/lib/cron-auth";
import { tags } from "@/lib/db/tags";
import { runReadinessChecks } from "@/lib/readiness/run";
import { scoreOf } from "@/lib/readiness/rules";
import { siteUrl } from "@/lib/site";

export const maxDuration = 120;

/** Daily AdSense readiness run (Vercel Cron, 02:00 UTC). */
export async function GET(request: Request) {
  if (!hasCronSecret(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const results = await runReadinessChecks(siteUrl);
  revalidateTag(tags.readiness, "max");
  return Response.json({
    score: scoreOf(results),
    total: results.length,
    checkedAt: new Date().toISOString(),
  });
}
