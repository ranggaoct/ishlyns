import { getTranslations } from "next-intl/server";
import {
  canServeAd,
  parseReservedSize,
  showAdPlaceholders,
} from "@/lib/adsense/slots";
import { getAdSlots } from "@/lib/db/queries/content";
import { getSettings } from "@/lib/db/queries/settings";
import type { AdSlot as AdSlotRow } from "@/lib/db/schema";
import { cn } from "@/lib/cn";
import { AdUnit } from "./ad-unit";

type Props = {
  pageType: AdSlotRow["pageType"];
  position: string;
  /** Page-level rules (thin content, empty results, per-article opt-out). */
  eligible?: boolean;
  className?: string;
};

/**
 * A reserved, labelled ad slot. In production it renders nothing until
 * AdSense is approved, the slot is on, it has an ad unit ID and the page
 * passes the content rules. When it does render, the height is reserved
 * before the ad loads so the layout never shifts.
 */
export async function AdSlot({
  pageType,
  position,
  eligible = true,
  className,
}: Props) {
  const [slots, settings] = await Promise.all([
    getAdSlots(pageType),
    getSettings(),
  ]);
  const slot = slots.find((s) => s.positionKey === position);
  if (!slot) return null;

  const live = canServeAd({
    adsenseStatus: settings.adsenseStatus,
    publisherId: settings.publisherId,
    slotEnabled: slot.enabled,
    adUnitId: slot.adUnitId,
    eligible,
  });
  const placeholder = !live && showAdPlaceholders() && slot.enabled && eligible;
  if (!live && !placeholder) return null;

  const t = await getTranslations("ad");
  const { width, height } = parseReservedSize(slot.reservedSize);

  return (
    <aside
      aria-label="Advertisement"
      className={cn("mx-auto w-full", className)}
      style={{ maxWidth: width ?? undefined }}
      data-ad-slot={`${pageType}:${position}`}
    >
      <p className="mb-1.5 text-center mono-label text-[11px] text-mu">
        {t("label")}
      </p>
      <div
        className={cn(
          "grid place-items-center overflow-hidden rounded-xl",
          placeholder ? "border border-dashed border-bd bg-sf/60" : "bg-sf/40",
        )}
        style={{ minHeight: height, height }}
      >
        {live ? (
          <AdUnit
            client={settings.publisherId!}
            slot={slot.adUnitId!}
            width={width}
            height={height}
          />
        ) : (
          <span className="mono-label text-[11px] text-mu">
            {slot.label} · {slot.reservedSize}
          </span>
        )}
      </div>
    </aside>
  );
}
