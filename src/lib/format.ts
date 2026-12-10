import type { AppLocale } from "@/i18n/routing";
import type { Product } from "@/lib/db/schema";

const intlLocale = (l: AppLocale) => (l === "id" ? "id-ID" : "en-US");

export function formatPrice(
  amount: number,
  currency: Product["currency"],
  locale: AppLocale,
) {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "IDR" ? 0 : 2,
    minimumFractionDigits: currency === "IDR" ? 0 : amount % 1 ? 2 : 0,
  }).format(amount);
}

export function formatDate(date: Date, locale: AppLocale) {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

const platformNames: Record<Product["platform"], string | null> = {
  lynk: "Lynk.id",
  gumroad: "Gumroad",
  whop: "Whop",
  affiliate: null,
  other: null,
};

/** Name shown on the buy button: the platform, or the checkout host. */
export function platformName(p: Pick<Product, "platform" | "checkoutUrl">) {
  const known = platformNames[p.platform];
  if (known) return known;
  try {
    return new URL(p.checkoutUrl ?? "").hostname.replace(/^www\./, "");
  } catch {
    return "partner site";
  }
}

/** Pick the locale's value, falling back to Indonesian. */
export function pick<T extends { id: string; en?: string | null }>(
  value: T,
  locale: AppLocale,
) {
  return (locale === "en" ? value.en : null) || value.id;
}
