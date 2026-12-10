import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { MonoLabel } from "@/components/ui/mono-label";
import { readingMinutes } from "@/lib/adsense/article-layout";
import type { ArticleSummary } from "@/lib/db/queries/articles";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";

type Props = {
  article: ArticleSummary;
  locale: AppLocale;
  category?: string | null;
  variant?: "grid" | "featured" | "row";
  index?: number;
  className?: string;
};

function Cover({
  article,
  category,
  sizes,
  priority,
}: {
  article: ArticleSummary;
  category?: string | null;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] bg-sf">
      {article.coverUrl ? (
        <Image
          src={article.coverUrl}
          alt={article.coverAlt ?? ""}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-end bg-gradient-to-br dot-grid from-soft to-sf p-5"
        >
          <span className="line-clamp-3 max-w-[85%] text-xl leading-tight font-semibold tracking-tight text-prt sm:text-2xl">
            {article.title}
          </span>
          {category && (
            <span className="absolute top-4 left-5 mono-label text-[11px] text-prt/80">
              {category}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export async function ArticleCard({
  article,
  locale,
  category,
  variant = "grid",
  index,
  className,
}: Props) {
  const t = await getTranslations("article");
  const meta = (
    <MonoLabel className="text-[11px]">
      {[
        category,
        formatDate(article.publishedAt, locale),
        t("minRead", { minutes: readingMinutes(article.wordCount) }),
      ]
        .filter(Boolean)
        .join(" · ")}
    </MonoLabel>
  );
  const title = (
    <Link
      href={`/guides/${article.slug}`}
      className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
    >
      {article.title}
    </Link>
  );

  if (variant === "row") {
    return (
      <article
        className={cn(
          "group relative flex gap-4 rounded-card p-3 transition-colors hover:bg-sf has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-prt",
          className,
        )}
      >
        {index !== undefined && (
          <span
            aria-hidden="true"
            className="font-mono text-sm text-mu tabular-nums"
          >
            {String(index).padStart(2, "0")}
          </span>
        )}
        <div className="min-w-0">
          {meta}
          <h3 className="mt-1.5 text-lg leading-snug font-semibold">{title}</h3>
          {article.dek && (
            <p className="mt-1 line-clamp-2 text-[15px] text-mu">
              {article.dek}
            </p>
          )}
        </div>
      </article>
    );
  }

  const featured = variant === "featured";
  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-card border border-bd bg-bg p-3 transition-colors hover:border-tx/20 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-prt",
        className,
      )}
    >
      <Cover
        article={article}
        category={category}
        priority={featured}
        sizes={
          featured
            ? "(min-width: 1024px) 640px, 100vw"
            : "(min-width: 768px) 33vw, 100vw"
        }
      />
      <div className="px-2 pt-4 pb-2">
        {meta}
        <h3
          className={cn(
            "mt-2 leading-snug font-semibold",
            featured ? "text-2xl sm:text-[28px]" : "text-lg",
          )}
        >
          {title}
        </h3>
        {article.dek && (
          <p
            className={cn(
              "mt-2 text-mu",
              featured
                ? "text-[17px] leading-relaxed"
                : "line-clamp-2 text-[15px]",
            )}
          >
            {article.dek}
          </p>
        )}
      </div>
    </article>
  );
}
