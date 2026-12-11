import { describe, expect, it } from "vitest";
import { emptyProductInput } from "@/lib/admin/product-input";
import { buildDoc } from "@/lib/content/doc";
import {
  emptyArticleLocale,
  imagesMissingAlt,
  linesToI18n,
  searchConsoleToken,
  validateArticle,
  validateProduct,
  validateSettings,
  type ProductInput,
} from "@/lib/validation/admin";
import { newsletterSchema } from "@/lib/validation/newsletter";

const product = (over: Partial<ProductInput> = {}): ProductInput => ({
  ...emptyProductInput(),
  ...over,
});
const errorsOf = (r: { ok: boolean; errors?: Record<string, string> }) =>
  r.ok ? {} : r.errors!;

describe("validateProduct", () => {
  it("a draft only needs the Indonesian name", () => {
    expect(errorsOf(validateProduct(product()))).toEqual({
      "name.id": "Add the Indonesian name",
    });
    const r = validateProduct(
      product({ name: { id: "Template Kasir", en: "" } }),
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.slug).toBe("template-kasir");
  });

  it("publish requires name, price and checkout URL", () => {
    const e = errorsOf(validateProduct(product({ intent: "publish" })));
    expect(Object.keys(e).sort()).toEqual(["checkoutUrl", "name.id", "price"]);
  });

  it("price must be numbers only", () => {
    for (const price of ["79.000", "Rp79000", "-5", "1e3", "79,000"])
      expect(
        errorsOf(validateProduct(product({ name: { id: "A", en: "" }, price })))
          .price,
      ).toBe("Numbers only, e.g. 79000");
    for (const price of ["0", "79000", "9.99"])
      expect(
        validateProduct(product({ name: { id: "A", en: "" }, price })).ok,
      ).toBe(true);
  });

  it("checkout URL must be https", () => {
    for (const checkoutUrl of [
      "http://lynk.id/x",
      "lynk.id/x",
      "javascript:alert(1)",
      "https://",
    ])
      expect(
        errorsOf(
          validateProduct(product({ name: { id: "A", en: "" }, checkoutUrl })),
        ).checkoutUrl,
      ).toBe("Must be a full https:// link");
  });

  it("publishes a complete product and ticks affiliate for the affiliate platform", () => {
    const r = validateProduct(
      product({
        intent: "publish",
        name: { id: "Template Kasir", en: "Cashier Template" },
        price: "79000",
        platform: "affiliate",
        checkoutUrl: "https://example.com/buy",
      }),
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.isAffiliate).toBe(true);
  });

  it("SaaS needs a tier to publish", () => {
    const base = {
      intent: "publish" as const,
      type: "saas" as const,
      name: { id: "Kasir Cloud", en: "" },
      price: "0",
      checkoutUrl: "https://example.com",
    };
    expect(errorsOf(validateProduct(product(base))).tiers).toBe(
      "Add at least one pricing tier",
    );
    const tier = {
      name: { id: "Pro", en: "" },
      price: "",
      period: { id: "", en: "" },
      featuresId: "",
      featuresEn: "",
      recommended: true,
      checkoutUrl: "http://x",
    };
    const e = errorsOf(validateProduct(product({ ...base, tiers: [tier] })));
    expect(e["tiers.0.price"]).toBe("Add a price");
    expect(e["tiers.0.checkoutUrl"]).toBe("Must be a full https:// link");
  });

  it("publishing requires alt text on images", () => {
    const e = errorsOf(
      validateProduct(
        product({
          intent: "publish",
          name: { id: "A", en: "A" },
          languages: ["id", "en"],
          price: "1",
          checkoutUrl: "https://x.com",
          images: [{ url: "https://x.com/a.webp", alt: { id: "", en: "" } }],
        }),
      ),
    );
    expect(e).toEqual({
      "images.0.alt.id": "Describe this image",
      "images.0.alt.en": "Describe this image in English",
    });
  });

  it("rejects bad shapes from a forged request", () => {
    expect(validateProduct({ ...product(), type: "course" }).ok).toBe(false);
    expect(validateProduct({ ...product(), languages: [] }).ok).toBe(false);
    expect(validateProduct(null).ok).toBe(false);
    expect(
      validateProduct({ ...product(), name: { id: "x".repeat(121), en: "" } })
        .ok,
    ).toBe(false);
  });
});

describe("validateArticle", () => {
  const imageDoc = (alt: string) => ({
    type: "doc" as const,
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Halo" }] },
      { type: "image", attrs: { src: "https://x.com/a.webp", alt } },
    ],
  });
  const article = (over: Record<string, unknown> = {}) => ({
    intent: "publish",
    categoryId: "",
    tags: [],
    author: "Rangga",
    coverUrl: "",
    publishAt: "",
    relatedProductIds: [],
    adsEnabled: true,
    content: {
      id: {
        ...emptyArticleLocale(),
        title: "Judul",
        body: buildDoc([["p", "Isi artikel."]]),
      },
      en: emptyArticleLocale(),
    },
    ...over,
  });

  it("publishes with Indonesian only and derives the slug", () => {
    const r = validateArticle(article());
    expect(r.ok ? r.data.content.id.slug : r.errors).toBe("judul");
  });

  it("blocks publish when an image has no alt text", () => {
    const a = article();
    (a.content as { id: { body: unknown } }).id.body = imageDoc("  ");
    expect(errorsOf(validateArticle(a))["content.id.body"]).toBe(
      "1 image needs alt text",
    );
    expect(imagesMissingAlt(imageDoc("Grafik penjualan"))).toBe(0);
  });

  it("a started English version must be complete to publish", () => {
    const a = article();
    (a.content as { en: { title: string } }).en.title = "Title";
    expect(errorsOf(validateArticle(a))["content.en.body"]).toMatch(
      /English article/,
    );
  });

  it("requires cover alt text when there is a cover", () => {
    expect(
      errorsOf(validateArticle(article({ coverUrl: "https://x.com/c.webp" }))),
    ).toHaveProperty("content.id.coverAlt");
  });
});

describe("validateSettings", () => {
  const settings = (over: Record<string, unknown> = {}) => ({
    siteName: "Rangkai",
    tagline: { id: "", en: "" },
    logoUrl: "",
    brandHex: "#5B4BFF",
    headingFont: "geist",
    defaultTheme: "system",
    defaultLocale: "detect",
    socials: Object.fromEntries(
      [
        "instagram",
        "tiktok",
        "youtube",
        "x",
        "linkedin",
        "facebook",
        "github",
      ].map((k) => [k, ""]),
    ),
    contactEmail: "",
    ga4Id: "",
    searchConsoleTag: "",
    ...over,
  });

  it("accepts the defaults", () => {
    expect(errorsOf(validateSettings(settings()))).toEqual({});
  });

  it("rejects a brand colour that fails WCAG AA with white text", () => {
    expect(
      errorsOf(validateSettings(settings({ brandHex: "#7DD3FC" }))).brandHex,
    ).toMatch(/4\.5:1/);
    expect(validateSettings(settings({ brandHex: "#0F766E" })).ok).toBe(true);
    expect(validateSettings(settings({ brandHex: "5B4BFF" })).ok).toBe(false);
  });

  it("checks GA4, socials and the Search Console tag", () => {
    expect(validateSettings(settings({ ga4Id: "UA-123" })).ok).toBe(false);
    expect(validateSettings(settings({ ga4Id: "G-ABC123XYZ" })).ok).toBe(true);
    const e = errorsOf(
      validateSettings(
        settings({
          socials: { ...settings().socials, x: "http://x.com/me" },
          searchConsoleTag: "<b>",
        }),
      ),
    );
    expect(Object.keys(e).sort()).toEqual(["searchConsoleTag", "socials.x"]);
  });

  it("extracts the Search Console token from the meta tag", () => {
    expect(
      searchConsoleToken(
        '<meta name="google-site-verification" content="abcDEF_123-xyz" />',
      ),
    ).toBe("abcDEF_123-xyz");
    expect(searchConsoleToken("abcDEF_123-xyz")).toBe("abcDEF_123-xyz");
    expect(searchConsoleToken('"><script>')).toBeNull();
  });
});

describe("newsletterSchema", () => {
  it("normalises the email and needs consent", () => {
    const r = newsletterSchema.safeParse({
      email: "  Ana@Example.COM ",
      consent: "on",
      locale: "en",
    });
    expect(r.success && r.data.email).toBe("ana@example.com");
    expect(
      newsletterSchema.safeParse({ email: "ana@example.com", locale: "en" })
        .success,
    ).toBe(false);
    expect(
      newsletterSchema.safeParse({ email: "not-an-email", consent: "on" })
        .success,
    ).toBe(false);
  });

  it("rejects bots that fill the honeypot and falls back to ID", () => {
    expect(
      newsletterSchema.safeParse({
        email: "a@b.co",
        consent: "on",
        website: "spam.com",
      }).success,
    ).toBe(false);
    const r = newsletterSchema.safeParse({
      email: "a@b.co",
      consent: "on",
      locale: "fr",
    });
    expect(r.success && r.data.locale).toBe("id");
  });
});

describe("linesToI18n", () => {
  it("pairs lines by position and skips blank pairs", () => {
    expect(linesToI18n("Satu\n\nTiga", "One\n\nThree\nFour")).toEqual([
      { id: "Satu", en: "One" },
      { id: "Tiga", en: "Three" },
      { id: "Four", en: "Four" },
    ]);
  });
});
