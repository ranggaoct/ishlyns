import { buttonClasses } from "@/components/ui/button";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import type { Product } from "@/lib/db/schema";

/**
 * Goes through /api/go (logs the click, then redirects to checkout).
 * Opens in a new tab; affiliate links are marked sponsored.
 */
export function BuyButton({
  product,
  from,
  label,
  tier,
  variant = "primary",
  className,
}: {
  product: Pick<Product, "id" | "isAffiliate">;
  from: string;
  label: string;
  tier?: number;
  variant?: "primary" | "dark" | "outline";
  className?: string;
}) {
  const qs = new URLSearchParams({ from });
  if (tier !== undefined) qs.set("tier", String(tier));
  return (
    <a
      href={`/api/go/${product.id}?${qs}`}
      target="_blank"
      rel={product.isAffiliate ? "sponsored nofollow noopener" : "noopener"}
      className={buttonClasses({
        variant,
        size: "lg",
        className: `w-full ${className ?? ""}`,
      })}
    >
      {label}
      <ArrowUpRightIcon size={18} />
    </a>
  );
}
