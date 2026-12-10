import { connection } from "next/server";
import { AdSlotsEditor } from "@/components/admin/ad-slots-editor";
import { FilterBar } from "@/components/admin/filter-bar";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/mono-label";
import {
  ADSENSE_STATUS_LABEL,
  PAGE_TYPE_LABEL,
  WIREFRAMES,
  type SlotPageType,
} from "@/lib/adsense/placements";
import { adminGetSettings, adminListAdSlots } from "@/lib/db/queries/admin";

export const metadata = { title: "Ad slots" };

export const instant = false;

const TYPES = Object.keys(PAGE_TYPE_LABEL) as SlotPageType[];

export default async function AdSlotsPage({
  searchParams,
}: PageProps<"/admin/ad-slots">) {
  await connection();
  const sp = await searchParams;
  const pageType: SlotPageType = TYPES.includes(sp.type as SlotPageType)
    ? (sp.type as SlotPageType)
    : "home";
  const [rows, settings] = await Promise.all([
    adminListAdSlots(pageType),
    adminGetSettings(),
  ]);

  // Order slots as they appear on the page.
  const order = [
    ...WIREFRAMES[pageType].main,
    ...(WIREFRAMES[pageType].side ?? []),
  ].flatMap((b) => ("slot" in b ? [b.slot] : []));
  const slots = [...rows].sort(
    (a, b) => order.indexOf(a.positionKey) - order.indexOf(b.positionKey),
  );
  const approved = settings.adsenseStatus === "approved";

  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="AdSense"
        title="Ad slots"
        description="Switch slots on or off and add their ad unit IDs. Every slot reserves its height so pages never jump."
        actions={
          <Badge tone={approved ? "ok" : "warn"} className="self-center">
            {ADSENSE_STATUS_LABEL[settings.adsenseStatus]}
          </Badge>
        }
      />
      <div className="mt-8">
        <FilterBar
          basePath="/admin/ad-slots"
          param="type"
          current={pageType === "home" ? "" : pageType}
          options={TYPES.map((t) => ({
            value: t === "home" ? "" : t,
            label: PAGE_TYPE_LABEL[t],
          }))}
        />
      </div>
      {/* Keyed so switching tabs starts from that page type's saved state. */}
      <AdSlotsEditor
        key={pageType}
        pageType={pageType}
        slots={slots.map((s) => ({
          id: s.id,
          positionKey: s.positionKey,
          label: s.label,
          reservedSize: s.reservedSize,
          enabled: s.enabled,
          adUnitId: s.adUnitId,
        }))}
      />
    </AdminPage>
  );
}
