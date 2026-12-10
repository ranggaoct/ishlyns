import type { ReactNode } from "react";
import type { ArticleLayout } from "@/lib/adsense/article-layout";
import type { RenderedBlock } from "@/lib/content/doc";

/**
 * Renders the article blocks with inserts (ads, the Resource card) at the
 * planned gaps. Block HTML comes from our whitelist renderer, never from
 * stored HTML, so it is safe to inject.
 */
export function ArticleBody({
  blocks,
  layout,
  inserts,
}: {
  blocks: RenderedBlock[];
  layout: ArticleLayout;
  inserts: {
    afterParagraph2?: ReactNode;
    midArticle?: ReactNode;
    resource?: ReactNode;
  };
}) {
  const at = new Map<number, ReactNode[]>();
  const add = (gap: number | null, node: ReactNode) => {
    if (gap === null || !node) return;
    at.set(gap, [...(at.get(gap) ?? []), node]);
  };
  add(layout.afterParagraph2, inserts.afterParagraph2);
  add(layout.midArticle, inserts.midArticle);
  add(layout.resource, inserts.resource);

  const segments: ReactNode[] = [];
  let html = "";
  blocks.forEach((b, i) => {
    html += b.html;
    const extra = at.get(i);
    if (extra) {
      segments.push(
        <div
          key={`p${i}`}
          className="prose-rk"
          dangerouslySetInnerHTML={{ __html: html }}
        />,
      );
      extra.forEach((node, j) =>
        segments.push(
          <div key={`i${i}-${j}`} className="my-10">
            {node}
          </div>,
        ),
      );
      html = "";
    }
  });
  if (html)
    segments.push(
      <div
        key="end"
        className="prose-rk"
        dangerouslySetInnerHTML={{ __html: html }}
      />,
    );
  return <>{segments}</>;
}
