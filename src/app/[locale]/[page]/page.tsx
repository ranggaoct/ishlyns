import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getPage } from "@/lib/db/queries/content";
import { getSettings } from "@/lib/db/queries/settings";
import { formatDate } from "@/lib/format";
import { isPageKey, PAGE_KEYS } from "@/lib/pages";
import { alternates } from "@/lib/seo";
import { renderDoc } from "@/lib/content/doc";

type Props = PageProps<"/[locale]/[page]">;

export function generateStaticParams() {
  return ["id", "en"].flatMap((locale) =>
    PAGE_KEYS.map((page) => ({ locale, page })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: l, page: key } = await params;
  if (!isPageKey(key)) return {};
  const locale = l as AppLocale;
  const p = await getPage(key, locale);
  if (!p) return {};
  return {
    title: p.title,
    alternates: alternates(locale, { id: `/${key}`, en: `/${key}` }),
  };
}

export default async function CmsContent({ params }: Props) {
  const { locale: l, page: key } = await params;
  if (!isPageKey(key)) notFound();
  const locale = l as AppLocale;
  const page = await getPage(key, locale);
  if (!page) notFound();
  const [t, settings] = await Promise.all([
    getTranslations("pages"),
    getSettings(),
  ]);

  return (
    <article className="mx-auto max-w-3xl px-5 pt-12 sm:px-6 sm:pt-16">
      <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none font-semibold tracking-[-0.04em]">
        {page.title}
      </h1>
      <p className="mt-4 mono-label text-mu">
        {t("updated")} · {formatDate(page.updatedAt, locale)}
      </p>
      <div
        className="prose-rk mt-10"
        dangerouslySetInnerHTML={{ __html: renderDoc(page.body).html }}
      />
      {key === "contact" && settings.contactEmail && (
        <p className="mt-10 rounded-card border border-bd bg-sf p-5 text-lg">
          {t("contactEmail")}{" "}
          <a
            href={`mailto:${settings.contactEmail}`}
            className="font-medium text-prt underline underline-offset-4"
          >
            {settings.contactEmail}
          </a>
        </p>
      )}
    </article>
  );
}
