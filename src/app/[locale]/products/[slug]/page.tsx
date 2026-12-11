import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { BuyButton } from "@/components/product/buy-button";
import { AdSlot } from "@/components/site/ad-slot";
import { Breadcrumb } from "@/components/site/breadcrumb";
import { JsonLd } from "@/components/site/json-ld";
import { ProductVisual } from "@/components/site/product-visual";
import { CheckIcon, PlayIcon } from "@/components/ui/icons";
import { Badge, MonoLabel } from "@/components/ui/mono-label";
import { getProductBySlug, listProductSlugs } from "@/lib/db/queries/products";
import type { Product } from "@/lib/db/schema";
import { formatPrice, pick, platformName } from "@/lib/format";
import { alternates } from "@/lib/seo";
import { withPlaceholder } from "@/lib/static-params";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/cn";

type Props = PageProps<"/[locale]/products/[slug]">;

export async function generateStaticParams() {
  const slugs = await listProductSlugs();
  return withPlaceholder(
    routing.locales.flatMap((locale) =>
      slugs.map((slug) => ({ locale, slug })),
    ),
  );
}

const nameOf = (p: Product, l: AppLocale) =>
  (l === "en" ? p.nameEn : null) ?? p.nameId;
const descOf = (p: Product, l: AppLocale) =>
  (l === "en" ? p.descEn : null) ?? p.descId;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: l, slug } = await params;
  const locale = l as AppLocale;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  const path = `/products/${p.slug}`;
  return {
    title: nameOf(p, locale),
    description: descOf(p, locale) ?? undefined,
    alternates: alternates(locale, { id: path, en: path }),
    openGraph: {
      title: nameOf(p, locale),
      // The image comes from opengraph-image.tsx (brand-colour card).
    },
  };
}

export default async function ProductContent({ params }: Props) {
  const { locale: l, slug } = await params;
  const locale = l as AppLocale;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [t, tp, ta] = await Promise.all([
    getTranslations("product"),
    getTranslations("products"),
    getTranslations("article"),
  ]);
  const name = nameOf(product, locale);
  const desc = descOf(product, locale);
  const platform = platformName(product);
  const from = `/${locale}/products/${product.slug}`;
  const typeLabel = tp(`types.${product.type}`);
  const isSaas = product.type === "saas" && (product.tiers?.length ?? 0) > 0;
  const price =
    product.price === 0
      ? tp("free")
      : formatPrice(product.price, product.currency, locale);
  const altFor = (i: number) =>
    product.imageAlts[i] ? pick(product.imageAlts[i], locale) : name;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 sm:px-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name,
          description: desc ?? undefined,
          image: product.images.length ? product.images : undefined,
          category: typeLabel,
          url: `${siteUrl}${from}`,
          offers: isSaas
            ? product.tiers!.map((tier) => ({
                "@type": "Offer",
                name: pick(tier.name, locale),
                price: tier.price,
                priceCurrency: product.currency,
                availability: "https://schema.org/InStock",
              }))
            : {
                "@type": "Offer",
                price: product.price,
                priceCurrency: product.currency,
                availability: "https://schema.org/InStock",
                url: `${siteUrl}${from}`,
              },
        }}
      />
      <Breadcrumb
        label={ta("breadcrumb")}
        items={[
          { href: "/", label: ta("home") },
          { href: "/products", label: tp("title") },
          { label: name },
        ]}
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <section aria-label={t("gallery")} className="space-y-3">
          <ProductVisual
            product={product}
            alt={altFor(0)}
            label={typeLabel}
            priority
            sizes="(min-width: 1024px) 600px, 100vw"
            className="rounded-card-lg"
          />
          {product.images.length > 1 && (
            <div className="grid grid-cols-3 gap-3">
              {product.images.slice(1, 4).map((src, i) => (
                <ProductVisual
                  key={src}
                  product={{ type: product.type, images: [src] }}
                  alt={altFor(i + 1)}
                  label={typeLabel}
                  sizes="200px"
                />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="product-title" className="lg:pt-2">
          <Badge tone="brand">{typeLabel}</Badge>
          <h1
            id="product-title"
            className="mt-4 text-[clamp(2rem,4.5vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em]"
          >
            {name}
          </h1>
          {desc && (
            <p className="mt-4 text-lg leading-relaxed text-mu">{desc}</p>
          )}

          {product.includedItems.length > 0 && (
            <div className="mt-8">
              <h2 className="mono-label text-mu">{t("included")}</h2>
              <ul className="mt-3 space-y-2.5">
                {product.includedItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-[16px]">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-okb text-ok">
                      <CheckIcon size={13} strokeWidth={2.5} />
                    </span>
                    {pick(item, locale)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!isSaas && (
            // Price and buy button stay together: no ad may sit between them.
            <div className="mt-8 rounded-card border border-bd bg-sf p-5">
              <p className="text-3xl font-semibold tracking-tight">{price}</p>
              <BuyButton
                product={product}
                from={from}
                label={t("buyOn", { platform })}
                className="mt-4"
              />
              <p className="mt-3 text-sm text-mu">
                {t("checkoutNote", { platform })}
              </p>
            </div>
          )}

          {product.demoUrl && (
            <a
              href={product.demoUrl}
              target="_blank"
              rel="noopener"
              className="mt-5 inline-flex min-h-11 items-center gap-2 font-medium text-prt underline underline-offset-4"
            >
              <PlayIcon size={16} />
              {t("demo")}
            </a>
          )}

          {product.languages.length > 0 && (
            <p className="mt-5 text-sm text-mu">
              {t("languages")}:{" "}
              {product.languages
                .map((x) => (x === "id" ? "Bahasa Indonesia" : "English"))
                .join(", ")}
            </p>
          )}
        </section>
      </div>

      {isSaas && (
        <section aria-label={tp("price")} className="mt-16">
          <div
            className={cn(
              "grid gap-5",
              product.tiers!.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2",
            )}
          >
            {product.tiers!.map((tier, i) => (
              <div
                key={i}
                className={cn(
                  "relative flex flex-col rounded-card-lg border p-6",
                  tier.recommended
                    ? "border-pr bg-soft shadow-[0_20px_50px_-25px_var(--pr)]"
                    : "border-bd bg-bg",
                )}
              >
                {tier.recommended && (
                  <Badge tone="lime" className="absolute -top-3 left-6">
                    {t("recommended")}
                  </Badge>
                )}
                <h2 className="text-xl font-semibold">
                  {pick(tier.name, locale)}
                </h2>
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight">
                    {tier.price === 0
                      ? tp("free")
                      : formatPrice(tier.price, product.currency, locale)}
                  </span>
                  <span className="text-mu">/ {pick(tier.period, locale)}</span>
                </p>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {tier.features.map((f, j) => (
                    <li key={j} className="flex items-start gap-3 text-[15px]">
                      <CheckIcon size={16} className="mt-1 shrink-0 text-ok" />
                      {pick(f, locale)}
                    </li>
                  ))}
                </ul>
                <BuyButton
                  product={product}
                  from={from}
                  tier={i}
                  variant={tier.recommended ? "primary" : "dark"}
                  label={t("choose", { tier: pick(tier.name, locale) })}
                  className="mt-6"
                />
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-mu">
            {t("checkoutNote", { platform })}
          </p>
        </section>
      )}

      {product.features.length > 0 && (
        <section aria-labelledby="who-for" className="mt-20">
          <h2 id="who-for" className="text-3xl font-semibold">
            {t("whoFor")}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {product.features.map((f, i) => (
              <div key={i} className="rounded-card border border-bd bg-sf p-6">
                <MonoLabel>{String(i + 1).padStart(2, "0")}</MonoLabel>
                <h3 className="mt-4 text-xl font-semibold">
                  {pick(f.title, locale)}
                </h3>
                <p className="mt-2 text-mu">{pick(f.body, locale)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {product.testimonials.length > 0 && (
        <section aria-labelledby="testimonials" className="mt-20">
          <h2 id="testimonials" className="text-3xl font-semibold">
            {t("testimonials")}
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {product.testimonials.map((q, i) => (
              <figure key={i} className="rounded-card border border-bd p-6">
                <blockquote className="text-lg leading-relaxed">
                  “{pick(q.quote, locale)}”
                </blockquote>
                <figcaption className="mt-4 text-sm text-mu">
                  <span className="font-medium text-tx">{q.author}</span>
                  {q.role && ` · ${q.role}`}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {product.faq.length > 0 && (
        <section aria-labelledby="faq" className="mt-20 max-w-3xl">
          <h2 id="faq" className="text-3xl font-semibold">
            {t("faq")}
          </h2>
          <div className="mt-6 divide-y divide-bd border-y border-bd">
            {product.faq.map((f, i) => (
              <details key={i} className="group py-2">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {pick(f.q, locale)}
                  <span
                    aria-hidden="true"
                    className="text-2xl text-mu transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-4 text-mu">{pick(f.a, locale)}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* The only ad on product pages: below the FAQ. */}
      <AdSlot
        pageType="product"
        position="below_faq"
        className="mt-16 max-w-3xl"
      />

      {product.isAffiliate && (
        <p className="mt-12 max-w-3xl rounded-card border border-bd bg-sf px-5 py-4 text-sm text-mu">
          {t("affiliate")}{" "}
          <Link
            href="/affiliate-disclosure"
            className="text-prt underline underline-offset-2"
          >
            {t("affiliateLink")}
          </Link>
        </p>
      )}
    </div>
  );
}
