import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guard";
import {
  ACCEPTED_TYPES,
  MAX_UPLOAD_BYTES,
  storeImage,
} from "@/lib/storage/images";

const kindSchema = z.enum(["articles", "products", "brand"]);

/** Admin image upload: multipart `file` + `kind`. Returns the WebP URL. */
export async function POST(req: Request) {
  try {
    await assertAdmin();
  } catch {
    return Response.json({ error: "Sign in again." }, { status: 401 });
  }

  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024)
    return Response.json(
      { error: "Images must be 8 MB or smaller." },
      { status: 413 },
    );

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const kind = kindSchema.safeParse(form?.get("kind"));
  if (!(file instanceof File) || !kind.success)
    return Response.json(
      { error: "Choose an image to upload." },
      { status: 400 },
    );
  if (!ACCEPTED_TYPES.includes(file.type))
    return Response.json(
      { error: "Use a JPG, PNG, WebP, AVIF or GIF image." },
      { status: 415 },
    );
  if (file.size > MAX_UPLOAD_BYTES)
    return Response.json(
      { error: "Images must be 8 MB or smaller." },
      { status: 413 },
    );

  try {
    const stored = await storeImage(await file.arrayBuffer(), kind.data);
    return Response.json(stored, { status: 201 });
  } catch (err) {
    console.error("[upload] failed", err);
    const message =
      err instanceof Error && err.message.includes("Vercel Blob")
        ? err.message
        : "That file could not be read as an image.";
    return Response.json({ error: message }, { status: 422 });
  }
}
