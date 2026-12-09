/** Cache tags. Admin writes call revalidateTag with these. */
export const tags = {
  settings: "settings",
  articles: "articles",
  article: (id: string) => `article:${id}`,
  products: "products",
  product: (id: string) => `product:${id}`,
  categories: "categories",
  pages: "pages",
  page: (key: string) => `page:${key}`,
  adSlots: "ad-slots",
  readiness: "readiness",
} as const;
