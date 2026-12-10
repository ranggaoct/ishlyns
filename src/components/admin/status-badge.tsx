import { Badge } from "@/components/ui/mono-label";

export type PublishStatus = "draft" | "published" | "scheduled";

/** Published / Scheduled / Draft. Scheduled items whose time passed read as Published. */
export function StatusBadge({
  status,
  publishedAt,
}: {
  status: PublishStatus;
  publishedAt?: Date | null;
}) {
  const live = status !== "draft" && isPast(publishedAt);
  if (status === "draft") return <Badge>Draft</Badge>;
  if (live) return <Badge tone="ok">Published</Badge>;
  return <Badge tone="warn">Scheduled</Badge>;
}

/** Evaluated per request: a scheduled item reads as Published once its time passes. */
function isPast(d: Date | null | undefined) {
  return Boolean(d && d.getTime() <= Date.now());
}

export function LangBadges({ id, en }: { id: boolean; en: boolean }) {
  return (
    <span className="inline-flex gap-1">
      {id && <Badge tone="brand">ID</Badge>}
      {en && <Badge tone="brand">EN</Badge>}
    </span>
  );
}

export function formatAdminDate(d: Date | null | undefined) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d);
}
