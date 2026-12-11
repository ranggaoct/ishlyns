"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/cn";

const labels: Record<AppLocale, { short: string; long: string }> = {
  id: { short: "ID", long: "Bahasa Indonesia" },
  en: { short: "EN", long: "English" },
};

/**
 * ID/EN switch rendered as real links, so it works without JavaScript and
 * crawlers can follow it. Choosing a language stores the NEXT_LOCALE cookie.
 */
export function LocaleSwitch({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const current = useLocale();

  return (
    <nav
      aria-label={t("language")}
      className={cn(
        "inline-flex items-center rounded-full border border-bd bg-sf p-0.5",
        className,
      )}
    >
      {routing.locales.map((loc) => {
        const active = loc === current;
        return (
          <Link
            key={loc}
            href={pathname}
            locale={loc}
            hrefLang={loc}
            lang={loc}
            aria-current={active ? "true" : undefined}
            className={cn(
              "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2.5 mono-label transition-colors",
              active ? "bg-bg text-tx shadow-sm" : "text-mu hover:text-tx",
            )}
          >
            {/* The accessible name keeps the visible "EN" (WCAG 2.5.3). */}
            {labels[loc].short}
            <span className="sr-only"> · {labels[loc].long}</span>
          </Link>
        );
      })}
    </nav>
  );
}
