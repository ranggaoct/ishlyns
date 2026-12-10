"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { ArrowUpRightIcon, CloseIcon, MenuIcon } from "@/components/ui/icons";
import { AdminThemeToggle } from "./admin-theme-toggle";

const ITEMS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/articles", label: "Articles" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/pages", label: "Pages" },
  { href: "/admin/ad-slots", label: "Ad slots" },
  { href: "/admin/readiness", label: "AdSense readiness" },
  { href: "/admin/settings", label: "Brand and settings" },
];

/** Admin sidebar; collapses to a menu button below lg. */
export function AdminNav({ siteName }: { siteName: string }) {
  const pathname = usePathname();
  // The menu remembers the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  const isActive = (href: string, exact?: boolean) =>
    exact
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-bd bg-bg/90 px-4 py-2 backdrop-blur lg:hidden">
        <Brand siteName={siteName} />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-sidebar"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpenOn(open ? null : pathname)}
          className="grid size-11 place-items-center rounded-full hover:bg-sf focus-visible:outline-2 focus-visible:outline-prt"
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
      <aside
        id="admin-sidebar"
        className={cn(
          "flex-col gap-6 border-r border-bd bg-sf/60 p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0",
          open ? "flex" : "hidden",
        )}
      >
        <div className="hidden lg:block">
          <Brand siteName={siteName} />
        </div>
        <nav aria-label="Admin" className="flex-1">
          <ul className="space-y-1">
            {ITEMS.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-prt",
                      active
                        ? "bg-soft text-prt"
                        : "text-mu hover:bg-bg hover:text-tx",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="space-y-2 border-t border-bd pt-4">
          <AdminThemeToggle />
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-mu hover:bg-bg hover:text-tx focus-visible:outline-2 focus-visible:outline-prt"
          >
            View site <ArrowUpRightIcon size={16} />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </aside>
    </>
  );
}

function Brand({ siteName }: { siteName: string }) {
  return (
    <Link
      href="/admin"
      className="flex min-h-11 items-center gap-2 rounded-full px-2 font-semibold focus-visible:outline-2 focus-visible:outline-prt"
    >
      <span className="grid size-7 place-items-center rounded-lg bg-pr text-sm text-white">
        {siteName.slice(0, 1).toUpperCase()}
      </span>
      {siteName}
      <span className="mono-label text-[11px] text-mu">admin</span>
    </Link>
  );
}
