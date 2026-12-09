"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { NavLinks, type NavItem } from "./nav-links";

export function MobileMenu({
  items,
  labels,
  children,
}: {
  items: NavItem[];
  labels: { open: string; close: string };
  /** Extra controls (language, theme, CTA) shown inside the panel. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [lastPath, setLastPath] = useState(pathname);

  // Close when the route changes (adjusting state during render).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? labels.close : labels.open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center rounded-full border border-bd bg-sf text-tx"
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-[calc(100%+8px)] rounded-card-lg border border-bd bg-bg p-3 shadow-xl shadow-black/5"
      >
        <NavLinks
          items={items}
          onNavigate={() => setOpen(false)}
          className="flex flex-col gap-1"
          itemClassName="w-full text-base"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-bd pt-3">
          {children}
        </div>
      </div>
    </div>
  );
}
