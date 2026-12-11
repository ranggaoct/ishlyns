import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  CatalogFilters,
  type CatalogQuery,
} from "@/components/product/catalog-filters";
import { GridSkeleton } from "@/components/site/grid-skeleton";
import { PageHeader } from "@/components/site/page-header";
import { ProductCard } from "@/components/site/product-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { listProducts, type ProductFilters } from "@/lib/db/queries/products";
import { alternates } from "@/lib/seo";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/products">): Promise<Metadata> {
  const locale = (await params).locale as AppLocale;
  const t = await getTranslations({ locale, namespace: "products" });
  return {
    title: t("title"),
    description: t("sub"),
    alternates: alternates(locale, { id: "/products", en: "/products" }),
  };
}

export default async function ProductsPage({
  params,
  searchParams,
}: PageProps<"/[locale]/products">) {
  const locale = (await params).locale as AppLocale;
  const t = await getTranslations("products");
  return (
    <>
      <PageHeader title={t("title")} sub={t("sub")} />
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Suspense fallback={<GridSkeleton count={3} />}>
          <Catalog locale={locale} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Catalog({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: PageProps<"/[locale]/products">["searchParams"];
}) {
  const sp = await searchParams;
  const query: CatalogQuery = {};
  const filters: ProductFilters = {};
  const type = one(sp.type);
  if (
    type === "template" ||
    type === "app" ||
    type === "ebook" ||
    type === "saas"
  )
    query.type = filters.type = type;
  const price = one(sp.price);
  if (price === "free" || price === "paid")
    query.price = filters.pricing = price;
  const lang = one(sp.lang);
  if (lang === "id" || lang === "en") query.lang = filters.language = lang;

  const [t, products] = await Promise.all([
    getTranslations("products"),
    listProducts(filters),
  ]);
  const filtered = Object.keys(query).length > 0;

  return (
    <>
      <CatalogFilters query={query} />
      {/* h2 keeps the outline H1 → H2 → card H3. */}
      <h2 className="mt-8 mono-label text-mu">
        <span role="status">{t("count", { count: products.length })}</span>
      </h2>
      <div className="mt-4">
        {products.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState title={t("empty")}>
            {filtered && (
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline" })}
              >
                {t("clear")}
              </Link>
            )}
          </EmptyState>
        )}
      </div>
    </>
  );
}
