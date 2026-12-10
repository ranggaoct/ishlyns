import { getTranslations } from "next-intl/server";
import { NewsletterForm } from "./newsletter-form";

export async function NewsletterBand() {
  const t = await getTranslations("newsletter");
  return (
    <section
      aria-labelledby="newsletter-title"
      className="mx-auto max-w-6xl px-5 sm:px-6"
    >
      <div className="relative overflow-hidden rounded-card-lg bg-ink px-6 py-12 text-white sm:px-12 sm:py-14">
        <div
          aria-hidden="true"
          className="absolute inset-0 [background-image:radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:22px_22px]"
        />
        <div className="relative grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
          <div>
            <h2
              id="newsletter-title"
              className="text-3xl font-semibold text-white sm:text-4xl"
            >
              {t("title")}
            </h2>
            <p className="mt-3 max-w-md text-[17px] text-white/75">
              {t("body")}
            </p>
          </div>
          <NewsletterForm />
        </div>
      </div>
    </section>
  );
}
