import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type CatalogQuery = { type?: string; price?: string; lang?: string };

const keys = ["type", "price", "lang"] as const;

/** Filter pills as links: state lives in the URL, works without JS. */
export async function CatalogFilters({ query }: { query: CatalogQuery }) {
  const t = await getTranslations("products");
  const href = (key: (typeof keys)[number], value?: string) => {
    const next = new URLSearchParams();
    for (const k of keys) {
      const v = k === key ? value : query[k];
      if (v) next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `/products?${qs}` : "/products";
  };
  const groups: {
    key: (typeof keys)[number];
    label: string;
    options: { value?: string; label: string }[];
  }[] = [
    {
      key: "type",
      label: t("type"),
      options: [
        { label: t("any") },
        ...(["template", "app", "ebook", "saas"] as const).map((v) => ({
          value: v,
          label: t(`types.${v}`),
        })),
      ],
    },
    {
      key: "price",
      label: t("price"),
      options: [
        { label: t("any") },
        { value: "free", label: t("free") },
        { value: "paid", label: t("paid") },
      ],
    },
    {
      key: "lang",
      label: t("language"),
      options: [
        { label: t("any") },
        { value: "id", label: t("langId") },
        { value: "en", label: t("langEn") },
      ],
    },
  ];
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:gap-8">
      {groups.map((g) => (
        <nav
          key={g.key}
          aria-label={g.label}
          className="flex flex-wrap items-center gap-2"
        >
          <span className="mr-1 mono-label text-mu">{g.label}</span>
          {g.options.map((o) => {
            const active = (query[g.key] ?? undefined) === o.value;
            return (
              <Link
                key={o.label}
                href={href(g.key, o.value)}
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                  active
                    ? "border-transparent bg-soft text-prt"
                    : "border-bd text-mu hover:bg-sf hover:text-tx",
                )}
              >
                {o.label}
              </Link>
            );
          })}
        </nav>
      ))}
    </div>
  );
}
