"use client";

export type UploadKind = "articles" | "products" | "brand";
export type Uploaded = { url: string; width: number; height: number };

/** Sends one image to the admin upload route (converted to WebP there). */
export async function uploadImage(
  file: File,
  kind: UploadKind,
): Promise<Uploaded> {
  const body = new FormData();
  body.set("file", file);
  body.set("kind", kind);
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as Partial<Uploaded> & {
    error?: string;
  };
  if (!res.ok || !json.url) throw new Error(json.error ?? "Upload failed.");
  return json as Uploaded;
}
