import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_UPLOAD_DIR } from "@/lib/storage/images";

/**
 * Serves images uploaded without Vercel Blob (local development only).
 * On Vercel, uploads always go to Blob and this route returns 404.
 */
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/dev-uploads/[...path]">,
) {
  if (process.env.VERCEL) return new Response("Not found", { status: 404 });
  const { path: parts } = await ctx.params;
  const rel = parts.join("/");
  if (!/^(articles|products|brand)\/[0-9a-f-]{36}\.webp$/.test(rel))
    return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(path.join(LOCAL_UPLOAD_DIR, rel));
    return new Response(data, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
