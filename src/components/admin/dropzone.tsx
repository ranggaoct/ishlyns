"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { uploadImage, type Uploaded, type UploadKind } from "./upload";

/**
 * Click-or-drop image picker. Uploads each file and reports the stored
 * WebP URL. Errors are shown inline.
 */
export function Dropzone({
  kind,
  multiple = false,
  onUploaded,
  label = "Drop an image here, or choose a file",
  hint = "JPG, PNG, WebP, AVIF or GIF up to 8 MB. Saved as WebP.",
  invalid,
  className,
}: {
  kind: UploadKind;
  multiple?: boolean;
  onUploaded: (image: Uploaded) => void;
  label?: string;
  hint?: string;
  invalid?: boolean;
  className?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = multiple ? Array.from(files) : [files[0]];
    setBusy((n) => n + list.length);
    for (const file of list) {
      try {
        onUploaded(await uploadImage(file, kind));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed.");
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div className={className}>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void handle(e.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed px-4 py-6 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-prt",
          over ? "border-pr bg-soft" : "border-bd bg-sf hover:border-tx/30",
          invalid && "border-er",
        )}
      >
        <span className="text-sm font-medium">
          {busy ? `Uploading ${busy} image${busy > 1 ? "s" : ""}…` : label}
        </span>
        <span className="text-xs text-mu">{hint}</span>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple={multiple}
          className="sr-only"
          onChange={(e) => void handle(e.target.files)}
        />
      </label>
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-er">
          {error}
        </p>
      )}
    </div>
  );
}
