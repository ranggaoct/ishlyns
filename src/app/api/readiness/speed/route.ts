import { revalidateTag } from "next/cache";
import { z } from "zod";
import { hasCronSecret } from "@/lib/cron-auth";
import { tags } from "@/lib/db/tags";
import { storeSpeedMeasurement } from "@/lib/readiness/run";

const body = z.object({
  lcpMs: z.number().nonnegative().max(120_000),
  cls: z.number().nonnegative().max(10),
  url: z.string().url().max(500).optional(),
  source: z.string().trim().min(1).max(60).default("Lighthouse CI"),
});

/**
 * Lighthouse CI posts its mobile LCP and CLS here (Bearer CRON_SECRET), so
 * the speed_layout check can report real numbers without a PSI key.
 */
export async function POST(request: Request) {
  if (!hasCronSecret(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "invalid", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  await storeSpeedMeasurement({
    ...parsed.data,
    measuredAt: new Date().toISOString(),
  });
  revalidateTag(tags.readiness, "max");
  return Response.json({ ok: true });
}
