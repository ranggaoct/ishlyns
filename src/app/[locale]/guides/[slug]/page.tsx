import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { ArticleBody } from "@/components/article/article-body";
import { Toc } from "@/components/article/toc";
import { AdSlot } from "@/components/site/ad-slot";
import { ArticleCard } from "@/components/site/article-card";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { ProductCard } from "@/components/site/product-card";
import { MonoLabel } from "@/components/ui/mono-label";
import {
  planArticleLayout,
  readingMinutes,
  THIN_CONTENT_WORDS,
} from "@/lib/adsense/article-layout";
import { renderDoc } from "@/lib/content/doc";
import {
  getArticleBody,
  getArticleBySlug,
  getRelatedArticles,
  listArticleSlugs,
  resolveArticleSlug,
} from "@/lib/db/queries/articles";
import { categoryName, listCategories } from "@/lib/db/queries/content";
import { getProductsByIds } from "@/lib/db/queries/products";
import { getSettings } from "@/lib/db/queries/settings";
import { formatDate } from "@/lib/format";
import { alternates } from "@/lib/seo";
import { withPlaceholder } from "@/lib/static-params";
import { siteUrl } from "@/lib/site";

type Props = PageProps<"/[locale]/guides/[slug]">;

export async function generateStaticParams() {
  const all = await Promise.all(
    routing.locales.map(async (locale) =>
      (await listArticleSlugs(locale)).map((slug) => ({ locale, slug })),
    ),
  );
  return withPlaceholder(all.flat());
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: l, slug } = await params;
  const locale = l as AppLocale;
  const a = await getArticleBySlug(locale, slug);
  if (!a) return {};
  const other: AppLocale = locale === "id" ? "en" : "id";
  return {
    title: a.seoTitle || a.title,
    description: a.seoDesc || a.dek || undefined,
    alternates: alternates(locale, {
      [locale]: `/guides/${a.slug}`,
      ...(a.altSlug ? { [other]: `/guides/${a.altSlug}` } : {}),
    }),
    openGraph: {
      type: "article",
      title: a.seoTitle || a.title,
      description: a.seoDesc || a.dek || undefined,
      publishedTime: a.publishedAt.toISOString(),
      modifiedTime: a.updatedAt.toISOString(),
      authors: [a.author],
      // The image comes from opengraph-image.tsx (brand-colour card).
    },
  };
}

// Params are read before any Suspense boundary so unknown slugs get a real
// 404 and other-language slugs a real 307. All data below is cached.
export default async function ArticlePage({ params }: Props) {
  const { locale: l, slug } = await params;
  const locale = l as AppLocale;
  const article = await getArticleBySlug(locale, slug);
  if (!article) {
    // A slug from the other language (e.g. after switching ID/EN).
    const correct = await resolveArticleSlug(locale, slug);
    if (correct && correct !== slug) redirect(`/${locale}/guides/${correct}`);
    notFound();
  }

  const [t, categories, related, relatedProducts, settings, source] =
    await Promise.all([
      getTranslations("article"),
      listCategories(),
      getRelatedArticles(locale, article),
      getProductsByIds(article.relatedProductIds.slice(0, 2)),
      getSettings(),
      getArticleBody(article.id, locale),
    ]);
  const category = categories.find((c) => c.id === article.categoryId);
  const catLabel = category ? categoryName(category, locale) : null;

  const { blocks, toc } = renderDoc(source);
  const resourceProduct = relatedProducts[0];
  const layout = planArticleLayout(blocks, {
    totalWords: article.wordCount,
    hasResource: Boolean(resourceProduct),
  });
  // Thin-content rule and the per-article switch gate every ad on the page.
  const adsOk = article.adsEnabled && article.wordCount >= THIN_CONTENT_WORDS;
  const other: AppLocale = locale === "id" ? "en" : "id";
  const url = `${siteUrl}/${locale}/guides/${article.slug}`;

  return (
    <article className="mx-auto max-w-6xl px-5 pt-8 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: article.title,
          description: article.dek ?? undefined,
          inLanguage: locale,
          datePublished: article.publishedAt.toISOString(),
          dateModified: article.updatedAt.toISOString(),
          author: { "@type": "Person", name: article.author },
          publisher: { "@type": "Organization", name: settings.siteName },
          image: article.coverUrl ?? undefined,
          mainEntityOfPage: url,
          wordCount: article.wordCount,
        }}
      />
      <Breadcrumb
        label={t("breadcrumb")}
        items={[
          { href: "/", label: t("home") },
          { href: "/guides", label: t("guides") },
          ...(category
            ? [{ href: `/category/${category.slug}`, label: catLabel! }]
            : []),
          { label: article.title },
        ]}
      />

      {/* No ad above the H1 (PRD section 7). */}
      <header className="mt-6 max-w-[760px]">
        {catLabel && <MonoLabel className="text-prt">{catLabel}</MonoLabel>}
        <h1 className="mt-3 text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.035em]">
          {article.title}
        </h1>
        {article.dek && (
          <p className="mt-4 text-xl leading-relaxed text-mu">{article.dek}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-mu">
          <span className="font-medium text-tx">
            {t("by", { author: article.author })}
          </span>
          <span aria-hidden="true">·</span>
          <time dateTime={article.publishedAt.toISOString()}>
            {formatDate(article.publishedAt, locale)}
          </time>
          <span aria-hidden="true">·</span>
          <span>
            {t("minRead", { minutes: readingMinutes(article.wordCount) })}
          </span>
          {article.altSlug && (
            <>
              <span aria-hidden="true">·</span>
              <Link
                href={`/guides/${article.altSlug}`}
                locale={other}
                hrefLang={other}
                lang={other}
                className="inline-flex min-h-11 items-center font-medium text-prt underline underline-offset-4 md:min-h-0"
              >
                {t("alsoIn")}
              </Link>
            </>
          )}
        </div>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,760px)_300px] lg:justify-between">
        <div className="min-w-0">
          {toc.length > 2 && (
            <details className="mb-8 rounded-card border border-bd bg-sf p-4 lg:hidden">
              <summary className="flex min-h-11 cursor-pointer items-center mono-label text-mu">
                {t("toc")}
              </summary>
              <Toc items={toc} title={t("toc")} className="mt-2" />
            </details>
          )}
          <ArticleBody
            blocks={blocks}
            layout={layout}
            inserts={{
              afterParagraph2: (
                <AdSlot
                  pageType="article"
                  position="after_paragraph_2"
                  eligible={adsOk}
                />
              ),
              midArticle: (
                <AdSlot
                  pageType="article"
                  position="mid_article"
                  eligible={adsOk}
                />
              ),
              resource: resourceProduct && (
                <ProductCard
                  product={resourceProduct}
                  locale={locale}
                  label={t("resource")}
                  className="sm:max-w-sm"
                />
              ),
            }}
          />
          <AdSlot
            pageType="article"
            position="end_of_article"
            eligible={adsOk}
            className="mt-12 max-w-none"
          />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-10">
            <Toc items={toc} title={t("toc")} />
            {/* Sidebar ad sits outside the TOC, desktop only. */}
            <AdSlot pageType="article" position="sidebar" eligible={adsOk} />
          </div>
        </aside>
      </div>

      {relatedProducts.length > 0 && (
        <section aria-labelledby="related-products" className="mt-20">
          <h2 id="related-products" className="text-2xl font-semibold">
            {t("relatedProducts")}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:max-w-[760px]">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-guides" className="mt-20">
          <h2 id="related-guides" className="text-2xl font-semibold">
            {t("related")}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => {
              const c = categories.find((x) => x.id === a.categoryId);
              return (
                <ArticleCard
                  key={a.id}
                  article={a}
                  locale={locale}
                  category={c ? categoryName(c, locale) : null}
                />
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}
