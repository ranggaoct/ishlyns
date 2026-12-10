import type { TiptapDoc } from "@/lib/db/schema";

/**
 * Minimal helpers for Tiptap document JSON: build docs from compact blocks
 * (used by the seed), count words, and render the subset of nodes we allow
 * to HTML with heading ids for the table of contents.
 */

type Mark = { type: string; attrs?: Record<string, unknown> };
type Node = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Node[];
  text?: string;
  marks?: Mark[];
};

export type Block = ["h2" | "h3" | "p", string] | ["ul" | "ol", string[]];

const text = (t: string): Node[] => (t ? [{ type: "text", text: t }] : []);
const para = (t: string): Node => ({ type: "paragraph", content: text(t) });

export function buildDoc(blocks: Block[]): TiptapDoc {
  return {
    type: "doc",
    content: blocks.map(([kind, value]) => {
      switch (kind) {
        case "h2":
          return { type: "heading", attrs: { level: 2 }, content: text(value) };
        case "h3":
          return { type: "heading", attrs: { level: 3 }, content: text(value) };
        case "p":
          return para(value);
        case "ul":
        case "ol":
          return {
            type: kind === "ul" ? "bulletList" : "orderedList",
            content: value.map((item) => ({
              type: "listItem",
              content: [para(item)],
            })),
          };
      }
    }),
  };
}

function plainText(node: Node): string {
  if (node.type === "text") return node.text ?? "";
  return (node.content ?? []).map(plainText).join(" ");
}

export function countWords(doc: TiptapDoc | null | undefined): number {
  if (!doc) return 0;
  const words = plainText(doc as Node)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.length;
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const safeHref = (href: unknown) =>
  typeof href === "string" && /^(https:\/\/|\/|#|mailto:)/i.test(href)
    ? href
    : null;

function renderMarks(t: string, marks: Mark[] = []): string {
  return marks.reduce((html, mark) => {
    switch (mark.type) {
      case "bold":
        return `<strong>${html}</strong>`;
      case "italic":
        return `<em>${html}</em>`;
      case "code":
        return `<code>${html}</code>`;
      case "link": {
        const href = safeHref(mark.attrs?.href);
        if (!href) return html;
        const external = href.startsWith("https://");
        return `<a href="${escapeHtml(href)}"${external ? ' rel="noopener" target="_blank"' : ""}>${html}</a>`;
      }
      default:
        return html;
    }
  }, escapeHtml(t));
}

export type TocItem = { id: string; text: string; level: 2 | 3 };

/** One top-level block of rendered HTML, used to place ads and cards. */
export type RenderedBlock = { kind: string; html: string; words: number };

/** Renders allowed nodes only; unknown nodes are dropped, never echoed. */
export function renderDoc(doc: TiptapDoc | null | undefined): {
  html: string;
  toc: TocItem[];
  blocks: RenderedBlock[];
} {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();

  const render = (node: Node): string => {
    const inner = () => (node.content ?? []).map(render).join("");
    switch (node.type) {
      case "doc":
        return inner();
      case "text":
        return renderMarks(node.text ?? "", node.marks);
      case "paragraph":
        return `<p>${inner()}</p>`;
      case "heading": {
        const level = node.attrs?.level === 3 ? 3 : 2;
        const label = plainText(node).trim();
        let id = slugify(label) || "section";
        const n = used.get(id) ?? 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n + 1}`;
        toc.push({ id, text: label, level });
        return `<h${level} id="${id}">${inner()}</h${level}>`;
      }
      case "bulletList":
        return `<ul>${inner()}</ul>`;
      case "orderedList":
        return `<ol>${inner()}</ol>`;
      case "listItem":
        return `<li>${inner()}</li>`;
      case "blockquote":
        return `<blockquote>${inner()}</blockquote>`;
      case "hardBreak":
        return "<br>";
      case "horizontalRule":
        return "<hr>";
      case "codeBlock":
        return `<pre><code>${escapeHtml(plainText(node))}</code></pre>`;
      case "image": {
        const src = safeHref(node.attrs?.src);
        const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
        return src
          ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async">`
          : "";
      }
      default:
        return "";
    }
  };

  const top = ((doc as Node | null | undefined)?.content ?? []) as Node[];
  const blocks = top
    .map((node) => ({
      kind: node.type,
      html: render(node),
      words: plainText(node).trim().split(/\s+/).filter(Boolean).length,
    }))
    .filter((b) => b.html);
  return { html: blocks.map((b) => b.html).join(""), toc, blocks };
}
