import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { countArticlesByCategory } from "@/lib/db/queries/articles";
import { categoryName, listCategories } from "@/lib/db/queries/content";
import { cn } from "@/lib/cn";

/** Category filter pills; categories with no live articles are hidden. */
export async function CategoryChips({
  locale,
  active,
}: {
  locale: AppLocale;
  active?: string;
}) {
  const [t, categories, counts] = await Promise.all([
    getTranslations("guides"),
    listCategories(),
    countArticlesByCategory(locale),
  ]);
  const chip = (isActive: boolean) =>
    cn(
      "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
      isActive
        ? "border-transparent bg-soft text-prt"
        : "border-bd text-mu hover:bg-sf hover:text-tx",
    );
  return (
    <nav aria-label={t("categories")} className="flex flex-wrap gap-2">
      <Link
        href="/guides"
        className={chip(!active)}
        aria-current={!active ? "page" : undefined}
      >
        {t("all")}
      </Link>
      {categories
        .filter((c) => counts[c.id])
        .map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className={chip(active === c.slug)}
            aria-current={active === c.slug ? "page" : undefined}
          >
            {categoryName(c, locale)}
            <span className="ml-1.5 font-mono text-xs opacity-70">
              {counts[c.id]}
            </span>
          </Link>
        ))}
    </nav>
  );
}
