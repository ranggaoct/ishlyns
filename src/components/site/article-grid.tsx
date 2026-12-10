import { Fragment } from "react";
import type { AppLocale } from "@/i18n/routing";
import type { ArticleSummary } from "@/lib/db/queries/articles";
import { categoryName, listCategories } from "@/lib/db/queries/content";
import { AdSlot } from "./ad-slot";
import { ArticleCard } from "./article-card";

/** Article grid with the in-feed ad after item 6 (category/listing pages). */
export async function ArticleGrid({
  articles,
  locale,
  adPageType,
}: {
  articles: ArticleSummary[];
  locale: AppLocale;
  adPageType?: "category";
}) {
  const categories = await listCategories();
  const name = (id: string | null) => {
    const c = categories.find((x) => x.id === id);
    return c ? categoryName(c, locale) : null;
  };
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((a, i) => (
        <Fragment key={a.id}>
          <ArticleCard
            article={a}
            locale={locale}
            category={name(a.categoryId)}
          />
          {adPageType && i === 5 && articles.length > 6 && (
            <AdSlot
              pageType={adPageType}
              position="in_feed_after_6"
              className="col-span-full max-w-none"
            />
          )}
        </Fragment>
      ))}
    </div>
  );
}
