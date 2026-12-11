import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MonoLabel } from "@/components/ui/mono-label";
import { currentYear } from "@/lib/year";
import { Logo } from "./logo";

export async function Footer({
  siteName = "Rangkai",
  logoUrl,
  tagline,
}: {
  siteName?: string;
  logoUrl?: string | null;
  tagline?: string | null;
}) {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const year = await currentYear();

  const columns = [
    {
      title: t("explore"),
      links: [
        { href: "/guides", label: nav("guides") },
        { href: "/products", label: nav("products") },
      ],
    },
    {
      title: t("company"),
      links: [
        { href: "/about", label: nav("about") },
        { href: "/contact", label: t("contact") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: "/privacy", label: t("privacy") },
        { href: "/terms", label: t("terms") },
        { href: "/disclaimer", label: t("disclaimer") },
        { href: "/affiliate-disclosure", label: t("affiliate") },
      ],
    },
  ];

  return (
    <footer className="mt-24 overflow-hidden border-t border-bd bg-bg">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-5 pt-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="col-span-2 max-w-xs md:col-span-1">
          <Logo name={siteName} logoUrl={logoUrl} />
          <p className="mt-3 text-[15px] leading-relaxed text-mu">
            {tagline || t("tagline")}
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <MonoLabel>{col.title}</MonoLabel>
            <ul className="mt-3 space-y-0.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex min-h-11 items-center text-[15px] text-tx/80 hover:text-prt md:min-h-9"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mx-auto mt-10 max-w-6xl px-5 sm:px-6">
        <p className="rounded-card border border-bd bg-sf px-4 py-3 text-sm leading-relaxed text-mu">
          {t("affiliateNotice")}{" "}
          <Link
            href="/affiliate-disclosure"
            className="text-prt underline underline-offset-2"
          >
            {t("affiliate")}
          </Link>
        </p>
        <p className="mt-6 text-sm text-mu">
          © {year} {siteName}. {t("rights")}
        </p>
      </div>

      {/* Decorative wordmark, drawn from a data attribute so it isn't read
          out or treated as low-contrast text. */}
      <div
        aria-hidden="true"
        data-wordmark={siteName}
        className="pointer-events-none mt-6 -mb-[0.22em] text-center text-[clamp(5rem,22vw,17rem)] leading-none font-semibold tracking-[-0.06em] text-tx/[0.06] select-none after:content-[attr(data-wordmark)]"
      />
    </footer>
  );
}
