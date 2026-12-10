import type { I18nText, Product } from "@/lib/db/schema";
import type { ProductInput } from "@/lib/validation/admin";

const t = (v: I18nText | null | undefined) => ({
  id: v?.id ?? "",
  en: v?.en ?? "",
});

export function emptyProductInput(): ProductInput {
  return {
    intent: "draft",
    type: "template",
    slug: "",
    name: { id: "", en: "" },
    desc: { id: "", en: "" },
    price: "",
    currency: "IDR",
    platform: "lynk",
    checkoutUrl: "",
    isAffiliate: false,
    images: [],
    included: [],
    features: [],
    faq: [],
    testimonials: [],
    tiers: [],
    demoUrl: "",
    languages: ["id"],
    publishAt: "",
  };
}

/** A stored product → the drawer's form state. */
export function productToInput(p: Product): ProductInput {
  return {
    id: p.id,
    intent: "draft",
    type: p.type,
    slug: p.slug,
    name: { id: p.nameId, en: p.nameEn ?? "" },
    desc: { id: p.descId ?? "", en: p.descEn ?? "" },
    price: String(p.price),
    currency: p.currency,
    platform: p.platform,
    checkoutUrl: p.checkoutUrl ?? "",
    isAffiliate: p.isAffiliate,
    images: p.images.map((url, i) => ({ url, alt: t(p.imageAlts[i]) })),
    included: p.includedItems.map(t),
    features: p.features.map((f) => ({ title: t(f.title), body: t(f.body) })),
    faq: p.faq.map((f) => ({ q: t(f.q), a: t(f.a) })),
    testimonials: p.testimonials.map((x) => ({
      quote: t(x.quote),
      author: x.author,
      role: x.role ?? "",
    })),
    tiers: (p.tiers ?? []).map((tier) => ({
      name: t(tier.name),
      price: String(tier.price),
      period: t(tier.period),
      featuresId: tier.features.map((f) => f.id).join("\n"),
      featuresEn: tier.features.map((f) => f.en ?? "").join("\n"),
      recommended: Boolean(tier.recommended),
      checkoutUrl: tier.checkoutUrl ?? "",
    })),
    demoUrl: p.demoUrl ?? "",
    languages: p.languages,
    publishAt: p.publishedAt?.toISOString() ?? "",
  };
}
