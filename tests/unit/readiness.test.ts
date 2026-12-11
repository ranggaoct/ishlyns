import { describe, expect, it } from "vitest";
import type { Inventory } from "@/lib/db/queries/inventory";
import {
  REQUIRED_PAGES,
  blockingPassed,
  runRules,
  scoreOf,
  type CheckKey,
  type ReadinessInput,
} from "@/lib/readiness/rules";
import { buildAdsTxt } from "@/lib/adsense/ads-txt";
import { robotsRules } from "@/lib/robots-rules";

const ID = "ca-pub-1234567890123456";
const words = (n: number, w = "kata") => Array(n).fill(w).join(" ");
const now = new Date("2026-12-01T00:00:00Z");

/** A site that passes every check that can pass. */
function passingInput(): ReadinessInput {
  const articles: Inventory["articles"] = Array.from(
    { length: 20 },
    (_, i) => ({
      id: `a${i}`,
      slug: { id: `artikel-${i}`, en: `article-${i}` },
      title: { id: `Artikel ${i}`, en: `Article ${i}` },
      words: { id: 900, en: 850 },
      text: { id: words(900), en: words(850, "word") },
      categoryId: "c1",
      updatedAt: now,
    }),
  );
  const products: Inventory["products"] = [
    {
      id: "p1",
      slug: "template-kasir",
      name: "Template Kasir",
      text: { id: words(320), en: words(310, "word") },
      updatedAt: now,
    },
  ];
  const pages: Inventory["pages"] = REQUIRED_PAGES.map((key) => ({
    key,
    published: true,
    title: { id: key, en: key },
    text: {
      id: words(key === "about" ? 400 : 120),
      en: words(key === "about" ? 400 : 120, "word"),
    },
    updatedAt: now,
  }));
  const categories: Inventory["categories"] = [
    {
      id: "c1",
      slug: "panduan",
      name: "Panduan",
      articles: { id: 20, en: 20 },
    },
  ];
  const livePaths = [
    "/id",
    "/en",
    ...articles.flatMap((a) => [
      `/id/guides/${a.slug.id}`,
      `/en/guides/${a.slug.en}`,
    ]),
    ...products.flatMap((p) => [
      `/id/products/${p.slug}`,
      `/en/products/${p.slug}`,
    ]),
    ...pages.flatMap((p) => [`/id/${p.key}`, `/en/${p.key}`]),
  ];
  return {
    inventory: { articles, products, pages, categories },
    publisherId: ID,
    cmpEnabled: true,
    head: [
      { path: "/id", hasSnippet: true },
      { path: "/en/guides/article-0", hasSnippet: true },
    ],
    adsTxt: { status: 200, body: buildAdsTxt(ID)! },
    robots: robotsRules("https://example.com"),
    sitemap: livePaths.map((path) => ({ path, alternates: {} })),
    navLinks: ["/guides", "/products", "/about", "/privacy", "/terms"],
    speed: {
      lcpMs: 1800,
      cls: 0.02,
      source: "lighthouse-ci",
      measuredAt: now.toISOString(),
    },
  };
}

const byKey = (input: ReadinessInput) =>
  Object.fromEntries(runRules(input).map((r) => [r.key, r])) as Record<
    CheckKey,
    ReturnType<typeof runRules>[number]
  >;

describe("readiness rules", () => {
  it("returns all 11 checks with the right kinds", () => {
    const results = runRules(passingInput());
    expect(results.map((r) => [r.key, r.kind])).toEqual([
      ["required_pages", "blocking"],
      ["content_volume", "blocking"],
      ["thin_pages", "blocking"],
      ["under_construction", "blocking"],
      ["navigation", "blocking"],
      ["publisher_verification", "blocking"],
      ["ads_txt", "warning"],
      ["consent", "warning"],
      ["sitemap_robots", "warning"],
      ["speed_layout", "warning"],
      ["copied_content", "warning"],
    ]);
  });

  it("a complete site passes everything except the unconfigured copy check", () => {
    const results = runRules(passingInput());
    const notPassing = results
      .filter((r) => r.status !== "pass")
      .map((r) => r.key);
    expect(notPassing).toEqual(["copied_content"]);
    expect(scoreOf(results)).toBe(10);
    expect(blockingPassed(results)).toBe(true);
  });

  it("blockingPassed is false for an empty result set", () => {
    expect(blockingPassed([])).toBe(false);
  });

  describe("required_pages", () => {
    it("fails when a page is a draft", () => {
      const i = passingInput();
      i.inventory.pages.find((p) => p.key === "terms")!.published = false;
      const r = byKey(i).required_pages;
      expect(r.status).toBe("fail");
      expect(r.detail).toContain("terms (ID+EN)");
      expect(blockingPassed(runRules(i))).toBe(false);
    });

    it("fails when English is missing", () => {
      const i = passingInput();
      const p = i.inventory.pages.find((p) => p.key === "disclaimer")!;
      p.text = { id: p.text.id };
      expect(byKey(i).required_pages.detail).toContain("disclaimer (EN)");
    });

    it("fails when a page doesn't exist at all", () => {
      const i = passingInput();
      i.inventory.pages = i.inventory.pages.filter((p) => p.key !== "contact");
      expect(byKey(i).required_pages.status).toBe("fail");
    });
  });

  describe("content_volume", () => {
    it("needs 20 articles of 800+ words", () => {
      const i = passingInput();
      i.inventory.articles[0].words = { id: 799, en: 799 };
      const r = byKey(i).content_volume;
      expect(r.status).toBe("fail");
      expect(r.detail).toMatch(/^19 of 20/);
    });

    it("counts an article once when either language is long enough", () => {
      const i = passingInput();
      i.inventory.articles[0].words = { id: 800, en: 400 };
      expect(byKey(i).content_volume.status).toBe("pass");
    });
  });

  describe("thin_pages", () => {
    it("flags a short article in one language", () => {
      const i = passingInput();
      i.inventory.articles[3].words = { id: 900, en: 299 };
      const r = byKey(i).thin_pages;
      expect(r.status).toBe("fail");
      expect(r.detail).toContain('article "Article 3" (EN, 299 words)');
      expect(r.fixUrl).toBe("/admin/articles/a3");
    });

    it("ignores a language the article isn't published in", () => {
      const i = passingInput();
      i.inventory.articles[3].slug = { id: "artikel-3" };
      i.inventory.articles[3].words = { id: 900 };
      i.sitemap = i.sitemap.filter((e) => e.path !== "/en/guides/article-3");
      expect(byKey(i).thin_pages.status).toBe("pass");
    });

    it("flags a short product page", () => {
      const i = passingInput();
      i.inventory.products[0].text.en = words(50);
      expect(byKey(i).thin_pages.detail).toContain(
        'product "Template Kasir" (EN, 50 words)',
      );
    });

    it("exempts legal and contact pages but not About", () => {
      const i = passingInput();
      expect(byKey(i).thin_pages.status).toBe("pass"); // legal pages are 120 words
      i.inventory.pages.find((p) => p.key === "about")!.text.id = words(100);
      expect(byKey(i).thin_pages.detail).toContain(
        'page "about" (ID, 100 words)',
      );
    });
  });

  describe("under_construction", () => {
    it.each([
      "Coming soon",
      "Lorem ipsum dolor",
      "Segera hadir",
      "under construction",
    ])("catches %j", (phrase) => {
      const i = passingInput();
      i.inventory.articles[5].text.en += ` ${phrase}`;
      expect(byKey(i).under_construction.status).toBe("fail");
    });

    it("catches an empty category", () => {
      const i = passingInput();
      i.inventory.categories.push({
        id: "c2",
        slug: "kosong",
        name: "Kosong",
        articles: { id: 0, en: 0 },
      });
      expect(byKey(i).under_construction.detail).toContain(
        'empty category "Kosong"',
      );
    });

    it("ignores placeholder text on unpublished pages", () => {
      const i = passingInput();
      i.inventory.pages.push({
        key: "faq",
        published: false,
        title: {},
        text: { id: "coming soon" },
        updatedAt: now,
      });
      expect(byKey(i).under_construction.status).toBe("pass");
    });

    it("doesn't match words that only contain the phrase", () => {
      const i = passingInput();
      i.inventory.articles[5].text.en += " upcoming soonish";
      expect(byKey(i).under_construction.status).toBe("pass");
    });
  });

  describe("navigation", () => {
    it("fails when a linked page isn't published", () => {
      const i = passingInput();
      i.navLinks.push("/affiliate-disclosure");
      i.inventory.pages.push({
        key: "affiliate-disclosure",
        published: false,
        title: {},
        text: {},
        updatedAt: now,
      });
      expect(byKey(i).navigation.detail).toContain(
        "/affiliate-disclosure (ID) is linked but not published",
      );
    });

    it("fails when a live page is missing from the sitemap", () => {
      const i = passingInput();
      i.sitemap = i.sitemap.filter(
        (e) => e.path !== "/id/products/template-kasir",
      );
      const r = byKey(i).navigation;
      expect(r.status).toBe("fail");
      expect(r.detail).toContain("/id/products/template-kasir");
    });
  });

  describe("publisher_verification", () => {
    it("fails without an ID, with an invalid one, or with a missing snippet", () => {
      let i = passingInput();
      i.publisherId = null;
      expect(byKey(i).publisher_verification.status).toBe("fail");
      i = passingInput();
      i.publisherId = "ca-pub-123";
      expect(byKey(i).publisher_verification.detail).toContain("isn't valid");
      i = passingInput();
      i.head![1].hasSnippet = false;
      expect(byKey(i).publisher_verification.detail).toContain(
        "/en/guides/article-0",
      );
    });

    it("passes on a valid ID when the live site couldn't be fetched", () => {
      const i = passingInput();
      i.head = null;
      expect(byKey(i).publisher_verification.status).toBe("pass");
    });
  });

  describe("ads_txt (warning only)", () => {
    it("warns when ads.txt is missing or wrong, never fails", () => {
      let i = passingInput();
      i.adsTxt = { status: 404, body: "" };
      expect(byKey(i).ads_txt.status).toBe("warning");
      i = passingInput();
      i.adsTxt = {
        status: 200,
        body: "google.com, pub-0000000000000000, DIRECT",
      };
      expect(byKey(i).ads_txt.status).toBe("warning");
      expect(blockingPassed(runRules(i))).toBe(true);
    });
  });

  it("consent warns when the CMP is off", () => {
    const i = passingInput();
    i.cmpEnabled = false;
    expect(byKey(i).consent.status).toBe("warning");
  });

  describe("sitemap_robots", () => {
    it("warns when robots.txt blocks Googlebot or the AdSense crawler", () => {
      let i = passingInput();
      i.robots = { rules: [{ userAgent: "*", disallow: "/" }], sitemap: "x" };
      expect(byKey(i).sitemap_robots.detail).toContain("blocks Googlebot");
      expect(byKey(i).sitemap_robots.detail).toContain(
        "blocks Mediapartners-Google",
      );
      i = passingInput();
      i.robots = {
        rules: [
          { userAgent: "*", allow: "/" },
          { userAgent: "Mediapartners-Google", disallow: "/" },
        ],
        sitemap: "x",
      };
      expect(byKey(i).sitemap_robots.detail).toBe(
        "robots.txt blocks Mediapartners-Google.",
      );
    });

    it("warns when a locale has no sitemap entries", () => {
      const i = passingInput();
      i.sitemap = i.sitemap.filter((e) => !e.path.startsWith("/en"));
      expect(byKey(i).sitemap_robots.detail).toContain("no EN pages");
    });
  });

  describe("speed_layout", () => {
    it.each([
      [{ lcpMs: 2500, cls: 0.02 }, "warning"],
      [{ lcpMs: 2499, cls: 0.1 }, "warning"],
      [{ lcpMs: 2499, cls: 0.099 }, "pass"],
    ])("%j → %s", (m, status) => {
      const i = passingInput();
      i.speed = { ...i.speed!, ...m };
      expect(byKey(i).speed_layout.status).toBe(status);
    });

    it("warns when not measured", () => {
      const i = passingInput();
      i.speed = null;
      expect(byKey(i).speed_layout.detail).toMatch(/^Not measured/);
    });
  });
});
