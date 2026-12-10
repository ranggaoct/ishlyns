import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];

/** Where local uploads go when no Blob token is set (development only). */
export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".uploads");

export type StoredImage = { url: string; width: number; height: number };

/**
 * Converts an upload to WebP (max 2000px wide, EXIF orientation applied,
 * metadata stripped) and stores it in Vercel Blob. Without a Blob token,
 * outside Vercel, it writes to .uploads/ so the admin works locally.
 */
export async function storeImage(
  input: ArrayBuffer,
  kind: "articles" | "products" | "brand",
): Promise<StoredImage> {
  const { data, info } = await sharp(Buffer.from(input), {
    limitInputPixels: 40_000_000,
    animated: false,
  })
    .rotate()
    .resize({ width: 2000, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });

  const name = `${kind}/${randomUUID()}.webp`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, data, {
      access: "public",
      contentType: "image/webp",
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return { url: blob.url, width: info.width, height: info.height };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Image uploads need Vercel Blob. Add a Blob store to the project.",
    );
  }
  const file = path.join(LOCAL_UPLOAD_DIR, name);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return {
    url: `/api/dev-uploads/${name}`,
    width: info.width,
    height: info.height,
  };
}
