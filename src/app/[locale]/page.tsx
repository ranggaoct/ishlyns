import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Badge, MonoLabel } from "@/components/ui/mono-label";

export default async function HomePage() {
  const t = await getTranslations("hero");

  return (
    <section className="relative isolate">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 dot-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-20 text-center sm:px-6 sm:pt-24">
        <Link
          href="/products"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-bd bg-bg py-1 pr-3 pl-1 text-sm text-tx hover:border-prt/40"
        >
          <Badge tone="lime">{t("new")}</Badge>
          <span>KasirKu Desk</span>
          <ArrowRightIcon size={14} className="text-mu" />
        </Link>

        <h1 className="mx-auto mt-7 max-w-4xl text-[clamp(2.5rem,7vw,5.25rem)] leading-[0.98] font-semibold tracking-[-0.045em]">
          {t("titleBefore")}{" "}
          <span className="accent-serif text-prt">{t("titleAccent")}</span>{" "}
          {t("titleAfter")}
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-mu sm:text-xl">
          {t("sub")}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/guides" className={buttonClasses({ size: "lg" })}>
            {t("ctaRead")}
            <ArrowRightIcon size={18} />
          </Link>
          <Link
            href="/products"
            className={buttonClasses({ variant: "outline", size: "lg" })}
          >
            {t("ctaBrowse")}
          </Link>
        </div>

        <MonoLabel className="mt-7 block">{t("mono")}</MonoLabel>
      </div>
    </section>
  );
}
