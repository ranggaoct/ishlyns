import { describe, expect, it } from "vitest";
import {
  planArticleLayout,
  readingMinutes,
} from "@/lib/adsense/article-layout";
import { buildDoc, countWords, renderDoc, slugify } from "@/lib/content/doc";
import type { TiptapDoc } from "@/lib/db/schema";

const para = (words: number) => ({ kind: "paragraph", words });
const heading = { kind: "heading", words: 3 };

describe("planArticleLayout", () => {
  it("puts the first ad after paragraph 2, skipping headings", () => {
    const blocks = [heading, para(50), heading, para(50), para(50), para(50)];
    expect(
      planArticleLayout(blocks, { totalWords: 300, hasResource: false }),
    ).toEqual({
      afterParagraph2: 3,
      midArticle: null,
      resource: null,
    });
  });

  it("no after-paragraph-2 ad when paragraph 2 is the last block", () => {
    const r = planArticleLayout([para(50), para(50)], {
      totalWords: 100,
      hasResource: false,
    });
    expect(r.afterParagraph2).toBeNull();
  });

  it("adds a mid-article ad only above 1,200 words", () => {
    const blocks = Array.from({ length: 20 }, () => para(60)); // 1,200 words
    expect(
      planArticleLayout(blocks, { totalWords: 1200, hasResource: false })
        .midArticle,
    ).toBeNull();
    const longer = Array.from({ length: 20 }, () => para(61));
    const r = planArticleLayout(longer, {
      totalWords: 1220,
      hasResource: false,
    });
    expect(r.midArticle).not.toBeNull();
    expect(Math.abs(r.midArticle! - r.afterParagraph2!)).toBeGreaterThanOrEqual(
      3,
    );
  });

  it("never puts the Resource card next to an ad", () => {
    for (let n = 4; n <= 30; n++) {
      const blocks = Array.from({ length: n }, (_, i) =>
        i % 4 === 3 ? heading : para(80),
      );
      const totalWords = blocks.reduce((s, b) => s + b.words, 0);
      const r = planArticleLayout(blocks, { totalWords, hasResource: true });
      const ads = [r.afterParagraph2, r.midArticle, n - 1].filter(
        (g) => g !== null,
      );
      if (r.resource !== null)
        for (const g of ads)
          expect(Math.abs(g - r.resource)).toBeGreaterThanOrEqual(2);
    }
  });

  it("skips the Resource card on very short articles", () => {
    const r = planArticleLayout([para(10), para(10), para(10)], {
      totalWords: 30,
      hasResource: true,
    });
    expect(r.resource).toBeNull();
  });

  it("reading time is at least one minute", () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(1000)).toBe(5);
  });
});

describe("renderDoc (sanitising CMS content)", () => {
  const doc = (content: unknown[]) => ({ type: "doc", content }) as TiptapDoc;

  it("escapes text and drops unknown nodes", () => {
    const { html } = renderDoc(
      doc([
        {
          type: "paragraph",
          content: [{ type: "text", text: '<script>alert("x")</script>' }],
        },
        { type: "iframe", attrs: { src: "https://evil.example" } },
        {
          type: "rawHtml",
          content: [{ type: "text", text: "<img onerror=alert(1)>" }],
        },
      ]),
    );
    expect(html).toBe(
      "<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>",
    );
  });

  it("drops javascript: and data: links but keeps the text", () => {
    const link = (href: string) =>
      renderDoc(
        doc([
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "go",
                marks: [{ type: "link", attrs: { href } }],
              },
            ],
          },
        ]),
      ).html;
    expect(link("javascript:alert(1)")).toBe("<p>go</p>");
    expect(link("data:text/html,x")).toBe("<p>go</p>");
    expect(link("http://insecure.example")).toBe("<p>go</p>");
    expect(link("https://example.com")).toBe(
      '<p><a href="https://example.com" rel="noopener" target="_blank">go</a></p>',
    );
    expect(link("/id/guides")).toBe('<p><a href="/id/guides">go</a></p>');
  });

  it("escapes attribute values in images", () => {
    const { html } = renderDoc(
      doc([
        {
          type: "image",
          attrs: { src: "https://x.com/a.webp", alt: '" onerror="x' },
        },
      ]),
    );
    expect(html).toContain('alt="&quot; onerror=&quot;x"');
    expect(
      renderDoc(
        doc([{ type: "image", attrs: { src: "javascript:x", alt: "a" } }]),
      ).html,
    ).toBe("");
  });

  it("builds a table of contents with unique ids", () => {
    const { toc, html } = renderDoc(
      buildDoc([
        ["h2", "Langkah pertama"],
        ["p", "isi"],
        ["h3", "Detail"],
        ["h2", "Langkah pertama"],
      ]),
    );
    expect(toc).toEqual([
      { id: "langkah-pertama", text: "Langkah pertama", level: 2 },
      { id: "detail", text: "Detail", level: 3 },
      { id: "langkah-pertama-2", text: "Langkah pertama", level: 2 },
    ]);
    expect(html).toContain('<h2 id="langkah-pertama-2">');
  });

  it("counts words and slugifies accented text", () => {
    expect(
      countWords(
        buildDoc([
          ["p", "satu dua  tiga"],
          ["ul", ["empat", "lima enam"]],
        ]),
      ),
    ).toBe(6);
    expect(slugify("  Café & Kasir: Panduan 2026!  ")).toBe(
      "cafe-kasir-panduan-2026",
    );
  });
});
