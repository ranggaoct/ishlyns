import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { Bento } from "@/components/home/bento";
import { BrowserPreview } from "@/components/home/browser-preview";
import { AdSlot } from "@/components/site/ad-slot";
import { ArticleCard } from "@/components/site/article-card";
import { NewsletterBand } from "@/components/site/newsletter-band";
import { ProductCard } from "@/components/site/product-card";
import { SectionHeader } from "@/components/site/section-header";
import { buttonClasses } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Badge, MonoLabel } from "@/components/ui/mono-label";
import { listArticles } from "@/lib/db/queries/articles";
import { categoryName, listCategories } from "@/lib/db/queries/content";
import { listProducts, productName } from "@/lib/db/queries/products";
import { siteUrl } from "@/lib/site";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = (await params).locale as AppLocale;
  const [t, th, { items: articles }, products, categories] = await Promise.all([
    getTranslations("home"),
    getTranslations("hero"),
    listArticles(locale, { pageSize: 4 }),
    listProducts(),
    listCategories(),
  ]);
  const catName = (id: string | null) => {
    const c = categories.find((x) => x.id === id);
    return c ? categoryName(c, locale) : null;
  };
  const newest = products[0];
  const [featured, ...rest] = articles;
  const host = new URL(siteUrl).host;

  return (
    <>
      {/* Hero: no ad above or inside it (PRD section 7). */}
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 dot-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
        />
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-16 text-center sm:px-6 sm:pt-20">
          {newest && (
            <Link
              href={`/products/${newest.slug}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bd bg-bg py-1 pr-3 pl-1 text-sm text-tx hover:border-prt/40"
            >
              <Badge tone="lime">{th("new")}</Badge>
              <span>{productName(newest, locale)}</span>
              <ArrowRightIcon size={14} className="text-mu" />
            </Link>
          )}
          <h1 className="mx-auto mt-7 max-w-4xl text-[clamp(2.5rem,7vw,5.25rem)] leading-[0.98] font-semibold tracking-[-0.045em]">
            {th("titleBefore")}{" "}
            <span className="accent-serif text-prt">{th("titleAccent")}</span>{" "}
            {th("titleAfter")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-mu sm:text-xl">
            {th("sub")}
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/guides" className={buttonClasses({ size: "lg" })}>
              {th("ctaRead")}
              <ArrowRightIcon size={18} />
            </Link>
            <Link
              href="/products"
              className={buttonClasses({ variant: "outline", size: "lg" })}
            >
              {th("ctaBrowse")}
            </Link>
          </div>
          <MonoLabel className="mt-7 block">{th("mono")}</MonoLabel>
          {featured && (
            <BrowserPreview
              label={t("preview")}
              url={`${host}/${locale}/guides/${featured.slug}`}
              title={featured.title}
              category={catName(featured.categoryId) ?? ""}
              resource={locale === "en" ? "Resource" : "Sumber daya"}
            />
          )}
        </div>
      </section>

      <div className="mt-8">
        <Bento />
      </div>

      {featured && (
        <section
          aria-labelledby="latest-title"
          className="mx-auto mt-24 max-w-6xl px-5 sm:px-6"
        >
          <SectionHeader
            id="latest-title"
            title={t("latest")}
            sub={t("latestSub")}
            action={
              <Link
                href="/guides"
                className={buttonClasses({ variant: "outline" })}
              >
                {t("viewAll")}
                <ArrowRightIcon size={16} />
              </Link>
            }
          />
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
            <ArticleCard
              article={featured}
              locale={locale}
              category={catName(featured.categoryId)}
              variant="featured"
            />
            <ol className="flex flex-col gap-1">
              {rest.slice(0, 3).map((a, i) => (
                <li key={a.id}>
                  <ArticleCard
                    article={a}
                    locale={locale}
                    category={catName(a.categoryId)}
                    variant="row"
                    index={i + 1}
                  />
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <AdSlot
        pageType="home"
        position="in_feed_after_guides"
        className="mt-16 max-w-6xl px-5 sm:px-6"
      />

      {products.length > 0 && (
        <section
          aria-labelledby="products-title"
          className="mx-auto mt-24 max-w-6xl px-5 sm:px-6"
        >
          <SectionHeader
            id="products-title"
            title={t("products")}
            sub={t("productsSub")}
            action={
              <Link
                href="/products"
                className={buttonClasses({ variant: "outline" })}
              >
                {t("allProducts")}
                <ArrowRightIcon size={16} />
              </Link>
            }
          />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, 3).map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-24">
        <NewsletterBand />
      </div>

      <AdSlot
        pageType="home"
        position="above_footer"
        className="mt-16 max-w-6xl px-5 sm:px-6"
      />
    </>
  );
}
