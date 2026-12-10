import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArticleEditor } from "@/components/admin/article-editor";
import { AdminPage } from "@/components/admin/page-header";
import {
  adminGetArticle,
  adminListCategories,
  adminProductOptions,
} from "@/lib/db/queries/admin";
import { emptyArticleLocale, type ArticleInput } from "@/lib/validation/admin";

export const metadata = { title: "Edit article" };

// Admin pages always render per request with fresh rows.
export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function EditArticlePage({
  params,
}: PageProps<"/admin/articles/[id]">) {
  await connection();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !UUID.test(id)) notFound();

  const [article, categories, products] = await Promise.all([
    isNew ? null : adminGetArticle(id),
    adminListCategories(),
    adminProductOptions(),
  ]);
  if (!isNew && !article) notFound();

  const initial: ArticleInput = article
    ? {
        id: article.id,
        intent: "draft",
        content: {
          id: {
            title: article.titleId,
            slug: article.slugId,
            dek: article.dekId ?? "",
            body: article.bodyJsonId ?? null,
            coverAlt: article.coverAltId ?? "",
            seoTitle: article.seoTitleId ?? "",
            seoDesc: article.seoDescId ?? "",
          },
          en: {
            title: article.titleEn ?? "",
            slug: article.slugEn ?? "",
            dek: article.dekEn ?? "",
            body: article.bodyJsonEn ?? null,
            coverAlt: article.coverAltEn ?? "",
            seoTitle: article.seoTitleEn ?? "",
            seoDesc: article.seoDescEn ?? "",
          },
        },
        categoryId: article.categoryId ?? "",
        tags: article.tags,
        author: article.author,
        coverUrl: article.coverBlobUrl ?? "",
        publishAt: article.publishedAt?.toISOString() ?? "",
        relatedProductIds: article.relatedProductIds,
        adsEnabled: article.adsEnabled,
      }
    : {
        intent: "draft",
        content: { id: emptyArticleLocale(), en: emptyArticleLocale() },
        categoryId: categories[0]?.id ?? "",
        tags: [],
        author: "Rangkai",
        coverUrl: "",
        publishAt: "",
        relatedProductIds: [],
        adsEnabled: true,
      };

  return (
    <AdminPage>
      <ArticleEditor
        initial={initial}
        status={article?.status ?? null}
        publishedAt={article?.publishedAt?.toISOString() ?? null}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.nameEn ? `${c.nameId} / ${c.nameEn}` : c.nameId,
        }))}
        products={products}
      />
    </AdminPage>
  );
}
