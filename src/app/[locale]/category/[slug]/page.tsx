import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { routing, type AppLocale } from "@/i18n/routing";
import { ArticleGrid } from "@/components/site/article-grid";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { CategoryChips } from "@/components/site/category-chips";
import { PageHeader } from "@/components/site/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { listArticles } from "@/lib/db/queries/articles";
import {
  categoryName,
  getCategoryBySlug,
  listCategories,
} from "@/lib/db/queries/content";
import { alternates } from "@/lib/seo";
import { withPlaceholder } from "@/lib/static-params";

export async function generateStaticParams() {
  const categories = await listCategories();
  return withPlaceholder(
    routing.locales.flatMap((locale) =>
      categories.map((c) => ({ locale, slug: c.slug })),
    ),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/category/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await getCategoryBySlug(slug);
  if (!c) return {};
  const l = locale as AppLocale;
  const path = `/category/${c.slug}`;
  return {
    title: categoryName(c, l),
    description: (l === "en" ? c.descriptionEn : c.descriptionId) ?? undefined,
    alternates: alternates(l, { id: path, en: path }),
  };
}

export default async function CategoryContent({
  params,
}: PageProps<"/[locale]/category/[slug]">) {
  const { locale: l, slug } = await params;
  const locale = l as AppLocale;
  const c = await getCategoryBySlug(slug);
  if (!c) notFound();
  const [t, ta, { items }] = await Promise.all([
    getTranslations("guides"),
    getTranslations("article"),
    listArticles(locale, { categoryId: c.id, pageSize: 60 }),
  ]);
  const name = categoryName(c, locale);
  return (
    <>
      <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-6">
        <Breadcrumb
          label={ta("breadcrumb")}
          items={[
            { href: "/", label: ta("home") },
            { href: "/guides", label: ta("guides") },
            { label: name },
          ]}
        />
      </div>
      <PageHeader
        title={name}
        sub={locale === "en" ? c.descriptionEn : c.descriptionId}
      >
        <CategoryChips locale={locale} active={c.slug} />
      </PageHeader>
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        {items.length ? (
          // In-feed ad after item 6; never on an empty listing.
          <ArticleGrid
            articles={items}
            locale={locale}
            adPageType="category"
            heading={t("count", { count: items.length })}
          />
        ) : (
          <EmptyState title={t("empty")} />
        )}
      </div>
    </>
  );
}
