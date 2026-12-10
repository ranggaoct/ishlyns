import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "AdSense readiness" };

// Built in Phase 5.
export default function ReadinessPage() {
  return (
    <AdminPage>
      <AdminPageHeader title="AdSense readiness" />
      <EmptyState className="mt-8" title="Not built yet">
        <p className="text-mu">The readiness checker is part of Phase 5.</p>
      </EmptyState>
    </AdminPage>
  );
}
