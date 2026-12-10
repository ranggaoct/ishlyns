import type { RenderedBlock } from "@/lib/content/doc";

/** Words above which the mid-article ad is allowed (PRD section 7). */
export const MID_ARTICLE_MIN_WORDS = 1200;
/** Internal thin-content guardrail: no ads on articles shorter than this. */
export const THIN_CONTENT_WORDS = 300;

export type ArticleLayout = {
  /** Gap index after which each item is inserted (gap i = after block i). */
  afterParagraph2: number | null;
  midArticle: number | null;
  resource: number | null;
};

/**
 * Decides where in-body ads and the single "Resource" product card go.
 * Rules: ad after the 2nd paragraph; mid-article ad only above 1,200 words;
 * at most one Resource card, never adjacent to an ad (including the
 * end-of-article ad, which sits after the last block).
 */
export function planArticleLayout(
  blocks: Pick<RenderedBlock, "kind" | "words">[],
  { totalWords, hasResource }: { totalWords: number; hasResource: boolean },
): ArticleLayout {
  const last = blocks.length - 1;
  const adGaps: number[] = [];

  let paragraphs = 0;
  let afterParagraph2: number | null = null;
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].kind === "paragraph" && ++paragraphs === 2) {
      // Only if content follows; otherwise the end-of-article ad covers it.
      if (i < last) afterParagraph2 = i;
      break;
    }
  }
  if (afterParagraph2 !== null) adGaps.push(afterParagraph2);

  let midArticle: number | null = null;
  if (totalWords > MID_ARTICLE_MIN_WORDS) {
    const half = totalWords / 2;
    let running = 0;
    for (let i = 0; i < last; i++) {
      running += blocks[i].words;
      if (running < half) continue;
      // Prefer the gap just before a heading, within the next few blocks.
      let gap = i;
      for (let j = i; j < Math.min(i + 4, last); j++) {
        if (blocks[j + 1]?.kind === "heading") {
          gap = j;
          break;
        }
      }
      if (adGaps.every((g) => Math.abs(g - gap) >= 3) && gap < last - 1) {
        midArticle = gap;
        adGaps.push(gap);
      }
      break;
    }
  }

  let resource: number | null = null;
  if (hasResource && blocks.length >= 4) {
    // The end-of-article ad occupies the gap after the last block.
    const taken = [...adGaps, last];
    const ok = (g: number) => taken.every((t) => Math.abs(t - g) >= 2);
    const target = Math.floor(blocks.length * 0.6);
    const candidates = Array.from({ length: last }, (_, g) => g)
      .filter(ok)
      // Before a heading reads best; then closest to ~60% of the way down.
      .sort(
        (a, b) =>
          Number(blocks[b + 1]?.kind === "heading") -
            Number(blocks[a + 1]?.kind === "heading") ||
          Math.abs(a - target) - Math.abs(b - target),
      );
    resource = candidates[0] ?? null;
  }

  return { afterParagraph2, midArticle, resource };
}

export function readingMinutes(words: number) {
  return Math.max(1, Math.round(words / 200));
}
