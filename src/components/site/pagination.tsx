import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";

export async function Pagination({
  page,
  totalPages,
  basePath,
}: {
  page: number;
  totalPages: number;
  basePath: string;
}) {
  if (totalPages <= 1) return null;
  const t = await getTranslations("guides");
  const href = (p: number) => (p === 1 ? basePath : `${basePath}?page=${p}`);
  return (
    <nav
      aria-label={t("pagination")}
      className="mt-12 flex items-center justify-between gap-4"
    >
      {page > 1 ? (
        <Link
          href={href(page - 1)}
          rel="prev"
          className={buttonClasses({ variant: "outline" })}
        >
          {t("prev")}
        </Link>
      ) : (
        <span />
      )}
      <span className="mono-label text-mu">
        {t("pageOf", { page, total: totalPages })}
      </span>
      {page < totalPages ? (
        <Link
          href={href(page + 1)}
          rel="next"
          className={buttonClasses({ variant: "outline" })}
        >
          {t("next")}
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
