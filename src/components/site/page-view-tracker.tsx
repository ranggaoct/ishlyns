"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Sends one first-party page view per route. No cookies, no IDs: the
 * server keeps only the path, locale, device type and referrer category.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  const firstLoad = useRef(true);

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    lastPath.current = pathname;
    const payload = JSON.stringify({
      path: pathname,
      url: window.location.href,
      // Only the first view in a tab has a meaningful external referrer.
      referrer: firstLoad.current ? document.referrer : "",
    });
    firstLoad.current = false;
    const blob = new Blob([payload], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/track", blob)) {
      fetch("/api/track", {
        method: "POST",
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  }, [pathname]);

  return null;
}
