/** Parses a reserved size ("120px" or "336x280") into box dimensions. */
export function parseReservedSize(size: string): {
  width: number | null;
  height: number;
} {
  const box = /^(\d+)\s*x\s*(\d+)$/i.exec(size.trim());
  if (box) return { width: Number(box[1]), height: Number(box[2]) };
  const h = /^(\d+)\s*px$/i.exec(size.trim());
  return { width: null, height: h ? Number(h[1]) : 120 };
}

/**
 * Whether a slot may show a real ad. Every condition must hold; any slot
 * position that is not in the code (e.g. above the hero) can never render.
 */
export function canServeAd(input: {
  adsenseStatus: string;
  publisherId: string | null;
  slotEnabled: boolean;
  adUnitId: string | null;
  eligible: boolean;
}) {
  return (
    input.adsenseStatus === "approved" &&
    Boolean(input.publisherId) &&
    input.slotEnabled &&
    Boolean(input.adUnitId) &&
    input.eligible
  );
}

/** Show dashed placeholders in development or when explicitly requested. */
export function showAdPlaceholders() {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.AD_PLACEHOLDERS === "1"
  );
}
