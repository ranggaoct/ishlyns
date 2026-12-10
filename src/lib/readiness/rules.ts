import type { MetadataRoute } from "next";
import type { AppLocale } from "@/i18n/routing";
import { adsTxtHasPublisher, isValidPublisherId } from "@/lib/adsense/ads-txt";
import type { Inventory } from "@/lib/db/queries/inventory";
import { robotsAllowsRoot } from "@/lib/robots-rules";
import type { SitemapEntry } from "@/lib/sitemap-entries";
import { wordCount } from "@/lib/text";

export type CheckKind = "blocking" | "warning";
export type CheckStatus = "pass" | "warning" | "fail";
export type CheckKey =
  | "required_pages"
  | "content_volume"
  | "thin_pages"
  | "under_construction"
  | "navigation"
  | "publisher_verification"
  | "ads_txt"
  | "consent"
  | "sitemap_robots"
  | "speed_layout"
  | "copied_content";

export type CheckResult = {
  key: CheckKey;
  kind: CheckKind;
  status: CheckStatus;
  detail: string;
  fixUrl: string | null;
  measurement?: Record<string, unknown>;
};

export type SpeedMeasurement = {
  lcpMs: number;
  cls: number;
  source: string;
  url?: string;
  measuredAt: string;
};

export type ReadinessInput = {
  inventory: Inventory;
  publisherId: string | null;
  cmpEnabled: boolean;
  /** Live HTML of sample pages; null when the site couldn't be fetched. */
  head: { path: string; hasSnippet: boolean }[] | null;
  /** Live /ads.txt; null when the site couldn't be fetched. */
  adsTxt: { status: number; body: string } | null;
  robots: MetadataRoute.Robots;
  sitemap: SitemapEntry[];
  /** Locale-less paths linked from the header and footer. */
  navLinks: string[];
  speed: SpeedMeasurement | null;
};

// Thresholds. The word counts are our own guardrails, not Google rules.
export const REQUIRED_PAGES = [
  "about",
  "contact",
  "privacy",
  "terms",
  "disclaimer",
];
export const MIN_ARTICLES = 20;
export const MIN_ARTICLE_WORDS = 800;
export const THIN_PAGE_WORDS = 300;
/** Pages exempt from the thin-content rule. */
export const THIN_EXEMPT = [
  "contact",
  "privacy",
  "terms",
  "disclaimer",
  "affiliate-disclosure",
];
export const LCP_MAX_MS = 2500;
export const CLS_MAX = 0.1;

const PLACEHOLDER_RE =
  /\b(coming soon|lorem ipsum|under construction|segera hadir|sedang dibangun|dalam pengerjaan)\b/i;

const LOCALES: AppLocale[] = ["id", "en"];
const LANG = { id: "ID", en: "EN" } as const;

/** "a, b and 3 more" */
function listSome(items: string[], max = 3): string {
  if (items.length <= max) return items.join(", ");
  return `${items.slice(0, max).join(", ")} and ${items.length - max} more`;
}

export function runRules(input: ReadinessInput): CheckResult[] {
  const inv = input.inventory;
  const out: CheckResult[] = [];
  const push = (r: CheckResult) => out.push(r);

  // ── required_pages ────────────────────────────────────────────────
  {
    const missing: string[] = [];
    for (const key of REQUIRED_PAGES) {
      const p = inv.pages.find((x) => x.key === key);
      const langs = LOCALES.filter(
        (l) => !(p?.published && p.text[l] !== undefined),
      );
      if (langs.length)
        missing.push(`${key} (${langs.map((l) => LANG[l]).join("+")})`);
    }
    push({
      key: "required_pages",
      kind: "blocking",
      status: missing.length ? "fail" : "pass",
      detail: missing.length
        ? `Not published in both languages: ${missing.join(", ")}.`
        : "About, Contact, Privacy, Terms and Disclaimer are published in ID and EN.",
      fixUrl: "/admin/pages",
    });
  }

  // ── content_volume ────────────────────────────────────────────────
  {
    const long = inv.articles.filter((a) =>
      LOCALES.some((l) => (a.words[l] ?? 0) >= MIN_ARTICLE_WORDS),
    ).length;
    push({
      key: "content_volume",
      kind: "blocking",
      status: long >= MIN_ARTICLES ? "pass" : "fail",
      detail: `${long} of ${MIN_ARTICLES} published articles have at least ${MIN_ARTICLE_WORDS} words (${inv.articles.length} published in total).`,
      fixUrl: "/admin/articles",
      measurement: { long, total: inv.articles.length },
    });
  }

  // ── thin_pages ────────────────────────────────────────────────────
  {
    const thin: { label: string; fix: string }[] = [];
    for (const a of inv.articles)
      for (const l of LOCALES)
        if (a.slug[l] && (a.words[l] ?? 0) < THIN_PAGE_WORDS)
          thin.push({
            label: `article "${a.title[l]}" (${LANG[l]}, ${a.words[l] ?? 0} words)`,
            fix: `/admin/articles/${a.id}`,
          });
    for (const p of inv.products)
      for (const l of LOCALES) {
        const w = wordCount(p.text[l]);
        if (w < THIN_PAGE_WORDS)
          thin.push({
            label: `product "${p.name}" (${LANG[l]}, ${w} words)`,
            fix: `/admin/products?q=${encodeURIComponent(p.name)}`,
          });
      }
    for (const p of inv.pages) {
      if (!p.published || THIN_EXEMPT.includes(p.key)) continue;
      for (const l of LOCALES) {
        const t = p.text[l];
        if (t === undefined) continue;
        const w = wordCount(t);
        if (w < THIN_PAGE_WORDS)
          thin.push({
            label: `page "${p.key}" (${LANG[l]}, ${w} words)`,
            fix: `/admin/pages/${p.key}`,
          });
      }
    }
    push({
      key: "thin_pages",
      kind: "blocking",
      status: thin.length ? "fail" : "pass",
      detail: thin.length
        ? `${thin.length} page${thin.length === 1 ? "" : "s"} under ${THIN_PAGE_WORDS} words: ${listSome(thin.map((t) => t.label))}.`
        : `Every indexable page has at least ${THIN_PAGE_WORDS} words (legal and contact pages excepted).`,
      fixUrl: thin[0]?.fix ?? "/admin/articles",
      measurement: { count: thin.length },
    });
  }

  // ── under_construction ────────────────────────────────────────────
  {
    const issues: { label: string; fix: string }[] = [];
    for (const c of inv.categories)
      if (!c.articles.id && !c.articles.en)
        issues.push({
          label: `empty category "${c.name}"`,
          fix: "/admin/articles",
        });
    const scan = (
      label: string,
      fix: string,
      texts: (string | undefined)[],
    ) => {
      const hit = texts.map((t) => t && PLACEHOLDER_RE.exec(t)).find(Boolean);
      if (hit)
        issues.push({ label: `"${hit[0].toLowerCase()}" in ${label}`, fix });
    };
    for (const a of inv.articles)
      scan(`article "${a.title.id}"`, `/admin/articles/${a.id}`, [
        a.text.id,
        a.text.en,
      ]);
    for (const p of inv.products)
      scan(
        `product "${p.name}"`,
        `/admin/products?q=${encodeURIComponent(p.name)}`,
        [p.text.id, p.text.en],
      );
    for (const p of inv.pages)
      if (p.published)
        scan(`page "${p.key}"`, `/admin/pages/${p.key}`, [
          p.text.id,
          p.text.en,
        ]);
    push({
      key: "under_construction",
      kind: "blocking",
      status: issues.length ? "fail" : "pass",
      detail: issues.length
        ? `Looks unfinished: ${listSome(issues.map((i) => i.label))}.`
        : 'No empty categories, "coming soon" or lorem ipsum found.',
      fixUrl: issues[0]?.fix ?? null,
    });
  }

  // ── navigation ────────────────────────────────────────────────────
  {
    const inSitemap = new Set(input.sitemap.map((e) => e.path));
    const problems: string[] = [];
    // Every header/footer link must lead to a published page in both languages.
    for (const link of input.navLinks) {
      const key = link.replace(/^\//, "");
      const page = inv.pages.find((p) => p.key === key);
      if (!page) continue; // listings like /guides always exist
      for (const l of LOCALES)
        if (!(page.published && page.text[l] !== undefined))
          problems.push(`${link} (${LANG[l]}) is linked but not published`);
    }
    // Every live page must be in the sitemap.
    const livePaths = [
      ...inv.articles.flatMap((a) =>
        LOCALES.filter((l) => a.slug[l]).map(
          (l) => `/${l}/guides/${a.slug[l]}`,
        ),
      ),
      ...inv.products.flatMap((p) =>
        LOCALES.map((l) => `/${l}/products/${p.slug}`),
      ),
      ...inv.pages
        .filter((p) => p.published)
        .flatMap((p) =>
          LOCALES.filter((l) => p.text[l] !== undefined).map(
            (l) => `/${l}/${p.key}`,
          ),
        ),
    ];
    const orphans = livePaths.filter((p) => !inSitemap.has(p));
    if (orphans.length)
      problems.push(`not in the sitemap: ${listSome(orphans)}`);
    push({
      key: "navigation",
      kind: "blocking",
      status: problems.length ? "fail" : "pass",
      detail: problems.length
        ? `${listSome(problems, 4)}.`
        : `All ${livePaths.length} published pages are in the sitemap, and every header and footer link works.`,
      fixUrl: "/admin/pages",
    });
  }

  // ── publisher_verification ────────────────────────────────────────
  {
    const valid = isValidPublisherId(input.publisherId);
    let status: CheckStatus = "pass";
    let detail: string;
    if (!valid) {
      status = "fail";
      detail = input.publisherId
        ? "The publisher ID isn't valid. It should be ca-pub- followed by 16 digits."
        : "No publisher ID yet. Add the ca-pub-… ID from your AdSense account.";
    } else if (input.head === null) {
      detail =
        "Couldn't fetch the live site from the server, so this wasn't checked live. The layout adds the AdSense script and meta tag to the head of every public page.";
    } else {
      const missing = input.head
        .filter((h) => !h.hasSnippet)
        .map((h) => h.path);
      status = missing.length ? "fail" : "pass";
      detail = missing.length
        ? `AdSense snippet missing on ${listSome(missing)}.`
        : `AdSense snippet found in the head of all ${input.head.length} pages checked.`;
    }
    push({
      key: "publisher_verification",
      kind: "blocking",
      status,
      detail,
      fixUrl: "/admin/readiness#publisher",
    });
  }

  // ── ads_txt ───────────────────────────────────────────────────────
  {
    const id = input.publisherId;
    let status: CheckStatus = "warning";
    let detail: string;
    if (!isValidPublisherId(id))
      detail = "Set a valid publisher ID first; /ads.txt is built from it.";
    else if (input.adsTxt === null) {
      status = "pass";
      detail =
        "Couldn't fetch the live site, so this wasn't checked live. /ads.txt is generated from the publisher ID.";
    } else if (input.adsTxt.status !== 200)
      detail = `/ads.txt answered HTTP ${input.adsTxt.status}.`;
    else if (!adsTxtHasPublisher(input.adsTxt.body, id))
      detail = "/ads.txt is served but doesn't contain your publisher ID.";
    else {
      status = "pass";
      detail = "/ads.txt is served and lists your publisher ID.";
    }
    push({
      key: "ads_txt",
      kind: "warning",
      status,
      detail,
      fixUrl: "/admin/readiness#publisher",
    });
  }

  // ── consent ───────────────────────────────────────────────────────
  push({
    key: "consent",
    kind: "warning",
    status: input.cmpEnabled ? "pass" : "warning",
    detail: input.cmpEnabled
      ? "Consent mode is on: ads and analytics storage default to denied for EEA, UK and Swiss visitors. Publish a GDPR message in AdSense › Privacy & messaging so Google's certified CMP asks for consent."
      : "Consent is off. Personalised ads for EEA, UK and Swiss visitors need a Google-certified CMP.",
    fixUrl: "/admin/readiness#consent",
  });

  // ── sitemap_robots ────────────────────────────────────────────────
  {
    const problems: string[] = [];
    for (const l of LOCALES)
      if (
        !input.sitemap.some(
          (e) => e.path === `/${l}` || e.path.startsWith(`/${l}/`),
        )
      )
        problems.push(`the sitemap has no ${LANG[l]} pages`);
    for (const ua of ["Googlebot", "Mediapartners-Google"])
      if (!robotsAllowsRoot(input.robots, ua))
        problems.push(`robots.txt blocks ${ua}`);
    if (!input.robots.sitemap)
      problems.push("robots.txt doesn't point to the sitemap");
    push({
      key: "sitemap_robots",
      kind: "warning",
      status: problems.length ? "warning" : "pass",
      detail: problems.length
        ? `${problems.join("; ")}.`
        : `Sitemap lists ${input.sitemap.length} URLs in ID and EN; robots.txt allows Googlebot and Mediapartners-Google.`,
      fixUrl: "/sitemap.xml",
    });
  }

  // ── speed_layout ──────────────────────────────────────────────────
  {
    const s = input.speed;
    const ok = s && s.lcpMs < LCP_MAX_MS && s.cls < CLS_MAX;
    push({
      key: "speed_layout",
      kind: "warning",
      status: ok ? "pass" : "warning",
      detail: !s
        ? "Not measured yet. Set PSI_API_KEY, or send Lighthouse results from CI."
        : `Mobile LCP ${(s.lcpMs / 1000).toFixed(2)}s (target < 2.5s), CLS ${s.cls.toFixed(3)} (target < 0.1). Source: ${s.source}, ${s.measuredAt.slice(0, 10)}.`,
      fixUrl: "https://pagespeed.web.dev/",
      measurement: s ?? undefined,
    });
  }

  // ── copied_content ────────────────────────────────────────────────
  push({
    key: "copied_content",
    kind: "warning",
    status: "warning",
    detail: "Not configured: no similarity-check provider has been chosen yet.",
    fixUrl: null,
  });

  return out;
}

export const scoreOf = (results: Pick<CheckResult, "status">[]) =>
  results.filter((r) => r.status === "pass").length;

export const blockingPassed = (
  results: Pick<CheckResult, "kind" | "status">[],
) =>
  results.length > 0 &&
  results.every((r) => r.kind !== "blocking" || r.status === "pass");
