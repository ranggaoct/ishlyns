"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** Requests one AdSense ad for the <ins> element once it is mounted. */
export function AdUnit({
  client,
  slot,
  width,
  height,
}: {
  client: string;
  slot: string;
  width: number | null;
  height: number;
}) {
  const pushed = useRef(false);
  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // The AdSense script is blocked or not loaded; the reserved box stays.
    }
  }, []);
  return (
    <ins
      className="adsbygoogle block"
      style={{ display: "block", width: width ?? "100%", height }}
      data-ad-client={client}
      data-ad-slot={slot}
    />
  );
}
