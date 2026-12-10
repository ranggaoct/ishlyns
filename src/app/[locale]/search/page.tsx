import { AdSlot } from "@/components/site/ad-slot";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Fragment, Suspense } from "react";
import type { AppLocale } from "@/i18n/routing";
import { ArticleCard } from "@/components/site/article-card";
import { GridSkeleton } from "@/components/site/grid-skeleton";
import { PageHeader } from "@/components/site/page-header";
import { ProductCard } from "@/components/site/product-card";
import { Button } from "@/components/ui/button";
import { SearchIcon } from "@/components/ui/icons";
import { EmptyState } from "@/components/ui/empty-state";
import { searchArticles } from "@/lib/db/queries/articles";
import { categoryName, listCategories } from "@/lib/db/queries/content";
import { searchProducts } from "@/lib/db/queries/products";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/search">): Promise<Metadata> {
  const locale = (await params).locale as AppLocale;
  const t = await getTranslations({ locale, namespace: "search" });
  // Result pages are thin by nature: keep them out of the index.
  return { title: t("title"), robots: { index: false, follow: true } };
}

export default async function SearchPage({
  params,
  searchParams,
}: PageProps<"/[locale]/search">) {
  const locale = (await params).locale as AppLocale;
  const t = await getTranslations("search");
  return (
    <>
      <PageHeader title={t("title")}>
        <Suspense
          fallback={
            <SearchForm
              locale={locale}
              label={t("label")}
              placeholder={t("placeholder")}
              submit={t("submit")}
            />
          }
        >
          <SearchFormWithQuery locale={locale} searchParams={searchParams} />
        </Suspense>
      </PageHeader>
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Suspense fallback={<GridSkeleton count={3} />}>
          <Results locale={locale} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

const readQuery = async (sp: PageProps<"/[locale]/search">["searchParams"]) => {
  const q = (await sp).q;
  return (Array.isArray(q) ? q[0] : (q ?? "")).trim().slice(0, 100);
};

function SearchForm({
  locale,
  label,
  placeholder,
  submit,
  defaultValue,
}: {
  locale: AppLocale;
  label: string;
  placeholder: string;
  submit: string;
  defaultValue?: string;
}) {
  return (
    <form
      role="search"
      action={`/${locale}/search`}
      className="flex max-w-2xl gap-2 rounded-full border border-bd bg-sf p-1.5"
    >
      <label htmlFor="q" className="sr-only">
        {label}
      </label>
      <span className="grid place-items-center pl-3 text-mu" aria-hidden="true">
        <SearchIcon />
      </span>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        maxLength={100}
        className="min-h-11 min-w-0 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-mu"
      />
      <Button type="submit" variant="dark">
        {submit}
      </Button>
    </form>
  );
}

async function SearchFormWithQuery({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: PageProps<"/[locale]/search">["searchParams"];
}) {
  const [t, q] = await Promise.all([
    getTranslations("search"),
    readQuery(searchParams),
  ]);
  return (
    <SearchForm
      locale={locale}
      label={t("label")}
      placeholder={t("placeholder")}
      submit={t("submit")}
      defaultValue={q}
    />
  );
}

async function Results({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: PageProps<"/[locale]/search">["searchParams"];
}) {
  const [t, q] = await Promise.all([
    getTranslations("search"),
    readQuery(searchParams),
  ]);
  if (q.length < 2) return <p className="text-mu">{t("prompt")}</p>;

  const [articles, products, categories] = await Promise.all([
    searchArticles(locale, q),
    searchProducts(locale, q),
    listCategories(),
  ]);
  // No ads on search results (thin by nature; never on empty results).
  if (!articles.length && !products.length)
    return <EmptyState title={t("empty", { query: q })} />;

  return (
    <div className="space-y-14">
      <p role="status" className="mono-label text-mu">
        {t("results", { query: q })}
      </p>
      {articles.length > 0 && (
        <section aria-labelledby="res-articles">
          <h2 id="res-articles" className="text-2xl font-semibold">
            {t("articles")}{" "}
            <span className="font-mono text-base text-mu">
              {articles.length}
            </span>
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a, i) => {
              const c = categories.find((x) => x.id === a.categoryId);
              return (
                <Fragment key={a.id}>
                  <ArticleCard
                    article={a}
                    locale={locale}
                    category={c ? categoryName(c, locale) : null}
                  />
                  {/* In-feed ad after item 6; results pages only. */}
                  {i === 5 && articles.length > 6 && (
                    <AdSlot
                      pageType="category"
                      position="in_feed_after_6"
                      className="col-span-full max-w-none"
                    />
                  )}
                </Fragment>
              );
            })}
          </div>
        </section>
      )}
      {products.length > 0 && (
        <section aria-labelledby="res-products">
          <h2 id="res-products" className="text-2xl font-semibold">
            {t("products")}{" "}
            <span className="font-mono text-base text-mu">
              {products.length}
            </span>
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
