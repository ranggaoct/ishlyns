"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

function beacon(payload: object) {
  const json = JSON.stringify(payload);
  const blob = new Blob([json], { type: "application/json" });
  if (!navigator.sendBeacon?.("/api/track", blob)) {
    fetch("/api/track", { method: "POST", body: json, keepalive: true }).catch(
      () => {},
    );
  }
}

/**
 * Sends one first-party page view per route, plus the time the page was
 * visible when the visitor leaves it or hides the tab. No cookies, no IDs:
 * the server keeps only the path, locale, device type and referrer category.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  const firstLoad = useRef(true);
  // Visible time on the current path.
  const visibleSince = useRef<number | null>(null);
  const engaged = useRef(0);

  useEffect(() => {
    const flush = () => {
      if (visibleSince.current !== null) {
        engaged.current += performance.now() - visibleSince.current;
        visibleSince.current = null;
      }
      if (lastPath.current && engaged.current >= 1000) {
        beacon({
          path: lastPath.current,
          url: window.location.href,
          engagedMs: Math.round(engaged.current),
        });
      }
      engaged.current = 0;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else visibleSince.current = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    // Leaving the previous route: report its engaged time first.
    if (lastPath.current) {
      if (visibleSince.current !== null)
        engaged.current += performance.now() - visibleSince.current;
      if (engaged.current >= 1000)
        beacon({
          path: lastPath.current,
          url: window.location.href,
          engagedMs: Math.round(engaged.current),
        });
    }
    engaged.current = 0;
    visibleSince.current =
      document.visibilityState === "visible" ? performance.now() : null;

    lastPath.current = pathname;
    beacon({
      path: pathname,
      url: window.location.href,
      // Only the first view in a tab has a meaningful external referrer.
      referrer: firstLoad.current ? document.referrer : "",
    });
    firstLoad.current = false;
  }, [pathname]);

  return null;
}
