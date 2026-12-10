import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { Badge } from "@/components/ui/mono-label";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import type { Product } from "@/lib/db/schema";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ProductVisual } from "./product-visual";

export async function ProductCard({
  product,
  locale,
  label,
  className,
}: {
  product: Product;
  locale: AppLocale;
  /** e.g. "Resource" when shown inside an article. */
  label?: string;
  className?: string;
}) {
  const t = await getTranslations("products");
  const name = (locale === "en" ? product.nameEn : null) ?? product.nameId;
  const desc = (locale === "en" ? product.descEn : null) ?? product.descId;
  const price =
    product.price === 0
      ? t("free")
      : formatPrice(product.price, product.currency, locale);

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-card border border-bd bg-bg p-3 transition-colors hover:border-tx/20",
        className,
      )}
    >
      <ProductVisual
        product={product}
        alt={name}
        label={t(`types.${product.type}`)}
      />
      <div className="flex flex-1 flex-col px-2 pt-4 pb-2">
        <div className="flex items-center gap-2">
          {label && <Badge tone="lime">{label}</Badge>}
          <Badge tone="brand">{t(`types.${product.type}`)}</Badge>
        </div>
        <h3 className="mt-3 text-lg leading-snug font-semibold">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
          >
            {name}
          </Link>
        </h3>
        {desc && (
          <p className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-mu">
            {desc}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="text-lg font-semibold tracking-tight">{price}</span>
          <span
            aria-hidden="true"
            className="grid size-11 place-items-center rounded-full bg-tx text-bg transition-transform group-hover:-rotate-12 group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-2 group-has-[:focus-visible]:outline-prt"
          >
            <ArrowUpRightIcon />
          </span>
        </div>
      </div>
    </article>
  );
}
