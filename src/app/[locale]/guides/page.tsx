import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import type { AppLocale } from "@/i18n/routing";
import { ArticleGrid } from "@/components/site/article-grid";
import { CategoryChips } from "@/components/site/category-chips";
import { PageHeader } from "@/components/site/page-header";
import { Pagination } from "@/components/site/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { GridSkeleton } from "@/components/site/grid-skeleton";
import { listArticles } from "@/lib/db/queries/articles";
import { alternates } from "@/lib/seo";

const PAGE_SIZE = 12;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/guides">): Promise<Metadata> {
  const locale = (await params).locale as AppLocale;
  const t = await getTranslations({ locale, namespace: "guides" });
  return {
    title: t("title"),
    description: t("sub"),
    alternates: alternates(locale, { id: "/guides", en: "/guides" }),
  };
}

export default async function GuidesPage({
  params,
  searchParams,
}: PageProps<"/[locale]/guides">) {
  const locale = (await params).locale as AppLocale;
  const t = await getTranslations("guides");
  return (
    <>
      <PageHeader title={t("title")} sub={t("sub")}>
        <CategoryChips locale={locale} />
      </PageHeader>
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Suspense fallback={<GridSkeleton />}>
          <GuideResults locale={locale} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function GuideResults({
  locale,
  searchParams,
}: {
  locale: AppLocale;
  searchParams: PageProps<"/[locale]/guides">["searchParams"];
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(String(sp.page ?? "1"), 10) || 1);
  const [t, { items, total }] = await Promise.all([
    getTranslations("guides"),
    listArticles(locale, { page, pageSize: PAGE_SIZE }),
  ]);
  if (!items.length) return <EmptyState title={t("empty")} />;
  return (
    <>
      <ArticleGrid
        articles={items}
        locale={locale}
        adPageType="category"
        heading={t("count", { count: total })}
      />
      <Pagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        basePath="/guides"
      />
    </>
  );
}
