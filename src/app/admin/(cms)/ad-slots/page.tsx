import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Ad slots" };

// Built in Phase 5.
export default function AdSlotsPage() {
  return (
    <AdminPage>
      <AdminPageHeader title="Ad slots" />
      <EmptyState className="mt-8" title="Not built yet">
        <p className="text-mu">The ad slot manager is part of Phase 5.</p>
      </EmptyState>
    </AdminPage>
  );
}
