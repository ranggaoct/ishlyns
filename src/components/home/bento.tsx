import { getTranslations } from "next-intl/server";
import { MonoLabel } from "@/components/ui/mono-label";

export async function Bento() {
  const t = await getTranslations("home.bento");
  return (
    <section
      aria-labelledby="bento-title"
      className="mx-auto max-w-6xl px-5 sm:px-6"
    >
      <h2 id="bento-title" className="sr-only">
        {t("label")}
      </h2>
      <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
        <div className="rounded-card-lg border border-bd bg-sf p-7 md:col-span-2">
          <MonoLabel>01</MonoLabel>
          <h3 className="mt-6 text-2xl font-semibold">{t("guidesTitle")}</h3>
          <p className="mt-2 max-w-md text-[17px] text-mu">{t("guidesBody")}</p>
        </div>
        <div className="rounded-card-lg bg-ink p-7 text-white md:row-span-2">
          <MonoLabel className="text-white/60">02</MonoLabel>
          <h3 className="mt-6 text-2xl font-semibold text-white">
            {t("langTitle")}
          </h3>
          <p className="mt-2 text-[17px] text-white/70">{t("langBody")}</p>
          <div aria-hidden="true" className="mt-8 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1.5 font-mono text-xs">
              ID
            </span>
            <span className="rounded-full bg-lime px-3 py-1.5 font-mono text-xs text-ink">
              EN
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 font-mono text-xs">
              ☀
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 font-mono text-xs">
              ☾
            </span>
          </div>
        </div>
        <div className="rounded-card-lg border border-bd bg-soft p-7">
          <MonoLabel className="text-prt">03</MonoLabel>
          <h3 className="mt-6 text-2xl font-semibold">{t("toolsTitle")}</h3>
          <p className="mt-2 text-[17px] text-mu">{t("toolsBody")}</p>
        </div>
        <div className="rounded-card-lg border border-bd bg-bg p-7">
          <MonoLabel>04</MonoLabel>
          <h3 className="mt-6 text-2xl font-semibold">{t("adsTitle")}</h3>
          <p className="mt-2 text-[17px] text-mu">{t("adsBody")}</p>
        </div>
      </div>
    </section>
  );
}
