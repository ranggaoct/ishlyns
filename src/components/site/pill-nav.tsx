import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";
import { ArrowRightIcon, SearchIcon } from "@/components/ui/icons";
import { LocaleSwitch } from "./locale-switch";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export async function PillNav({
  siteName,
  logoUrl,
}: {
  siteName?: string;
  logoUrl?: string | null;
}) {
  const t = await getTranslations("nav");
  const items = [
    { href: "/guides", label: t("guides") },
    { href: "/products", label: t("products") },
    { href: "/about", label: t("about") },
  ];

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-tx focus:px-4 focus:py-2.5 focus:text-bg"
      >
        {t("skip")}
      </a>
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-bd bg-bg/80 py-1.5 pr-1.5 pl-4 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70">
        <Logo name={siteName} logoUrl={logoUrl} />

        <nav aria-label="Main" className="hidden md:block">
          <NavLinks items={items} className="flex items-center gap-1" />
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/search"
            aria-label={t("searchLabel")}
            title={t("search")}
            className="inline-flex size-11 items-center justify-center rounded-full border border-bd bg-sf text-tx transition-colors hover:bg-bg"
          >
            <SearchIcon />
          </Link>
          <LocaleSwitch />
          <ThemeToggle />
          <Link
            href="/products"
            className={buttonClasses({ variant: "dark", size: "sm" })}
          >
            {t("shop")}
            <ArrowRightIcon size={16} />
          </Link>
        </div>

        <MobileMenu
          items={items}
          labels={{ open: t("menu"), close: t("close") }}
        >
          <Link
            href="/search"
            aria-label={t("searchLabel")}
            title={t("search")}
            className="inline-flex size-11 items-center justify-center rounded-full border border-bd bg-sf text-tx transition-colors hover:bg-bg"
          >
            <SearchIcon />
          </Link>
          <LocaleSwitch />
          <ThemeToggle />
          <Link
            href="/products"
            className={buttonClasses({
              variant: "dark",
              size: "sm",
              className: "ml-auto",
            })}
          >
            {t("shop")}
            <ArrowRightIcon size={16} />
          </Link>
        </MobileMenu>
      </div>
    </header>
  );
}
