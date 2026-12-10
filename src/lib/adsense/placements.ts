/**
 * Where ads may go, per page type. Slot positions are fixed in code (the
 * admin can only switch them on/off and set ad unit IDs), and these lists
 * name the placements that can never hold an ad.
 */
export type SlotPageType = "home" | "article" | "product" | "category";

export const PAGE_TYPE_LABEL: Record<SlotPageType, string> = {
  home: "Homepage",
  article: "Article",
  product: "Product",
  category: "Category",
};

export const FORBIDDEN: Record<SlotPageType, string[]> = {
  home: ["Above or inside the hero"],
  article: [
    "Above the H1",
    "Inside the table of contents",
    "Next to a product (Resource) card",
  ],
  product: [
    "Between the price and the buy button",
    "Checkout or thank-you pages",
  ],
  category: ["Empty results pages (category, guides and search)"],
};

/** Applies to every page type. */
export const NEVER = "Legal, contact and admin pages never show ads.";

/** When a slot shows, beyond being switched on. */
export const SLOT_NOTE: Record<string, string> = {
  "article:sidebar": "Desktop only.",
  "category:in_feed_after_6":
    "Only when a list has more than 6 items. Also used on the guides list and search results.",
};

/**
 * Wireframe of each page type, top to bottom. A string is a content block;
 * { slot } is an ad position; { forbidden } marks a no-ad zone.
 */
export type WireBlock =
  | { content: string; tall?: boolean }
  | { slot: string }
  | { forbidden: string };

export type Wireframe = { main: WireBlock[]; side?: WireBlock[] };

export const WIREFRAMES: Record<SlotPageType, Wireframe> = {
  home: {
    main: [
      { content: "Navigation" },
      { forbidden: "Hero (no ads)" },
      { content: "Feature grid", tall: true },
      { content: "Latest guides", tall: true },
      { slot: "in_feed_after_guides" },
      { content: "Products" },
      { content: "Newsletter" },
      { slot: "above_footer" },
      { content: "Footer" },
    ],
  },
  article: {
    main: [
      { forbidden: "Breadcrumb and H1 (no ads above)" },
      { content: "Paragraph 1" },
      { content: "Paragraph 2" },
      { slot: "after_paragraph_2" },
      { content: "Body", tall: true },
      { slot: "mid_article" },
      { content: "Body" },
      { forbidden: "Resource card (no ads next to it)" },
      { content: "Body" },
      { slot: "end_of_article" },
      { content: "Related guides and products" },
    ],
    side: [{ forbidden: "Table of contents" }, { slot: "sidebar" }],
  },
  product: {
    main: [
      { content: "Gallery and buy box", tall: true },
      { forbidden: "Price → buy button (no ads between)" },
      { content: "Who it's for" },
      { content: "Testimonials" },
      { content: "FAQ" },
      { slot: "below_faq" },
      { content: "Affiliate disclosure" },
    ],
  },
  category: {
    main: [
      { content: "Title and filters" },
      { content: "Items 1–6", tall: true },
      { slot: "in_feed_after_6" },
      { content: "Items 7+", tall: true },
      { content: "Pagination" },
    ],
  },
};

export const ADSENSE_STATUS_LABEL: Record<string, string> = {
  not_applied: "not applied · ads not shown yet",
  pending: "approval pending · ads not shown yet",
  approved: "approved · ads show on enabled slots",
  rejected: "not approved · ads not shown",
};
