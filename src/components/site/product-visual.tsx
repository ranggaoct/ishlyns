import Image from "next/image";
import type { Product } from "@/lib/db/schema";
import { cn } from "@/lib/cn";

const tint: Record<Product["type"], string> = {
  template: "from-soft to-sf",
  app: "from-[color-mix(in_oklab,var(--lime)_35%,var(--sf))] to-sf",
  ebook: "from-[color-mix(in_oklab,var(--wa)_14%,var(--sf))] to-sf",
  saas: "from-soft to-[color-mix(in_oklab,var(--pr)_12%,var(--sf))]",
};

/** Product image, or a branded placeholder when none is uploaded yet. */
export function ProductVisual({
  product,
  alt,
  label,
  priority = false,
  sizes = "(min-width: 768px) 33vw, 100vw",
  className,
}: {
  product: Pick<Product, "type" | "images">;
  alt: string;
  label: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const src = product.images[0];
  return (
    <div
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-[16px] bg-gradient-to-br",
        tint[product.type],
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center dot-grid"
        >
          <span className="rounded-full border border-bd bg-bg/80 px-3 py-1.5 font-mono text-xs tracking-wide text-mu uppercase">
            {label}
          </span>
        </div>
      )}
    </div>
  );
}
