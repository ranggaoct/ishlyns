import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { ToastProvider } from "@/components/ui/toast";
import { requireAdmin } from "@/lib/auth/guard";
import { getSettings } from "@/lib/db/queries/settings";

export default function CmsLayout({ children }: LayoutProps<"/admin">) {
  return (
    <ToastProvider>
      <div className="lg:flex">
        <Suspense
          fallback={
            <div className="hidden w-64 shrink-0 border-r border-bd bg-sf/60 lg:block" />
          }
        >
          <Nav />
        </Suspense>
        <main id="main" className="min-w-0 flex-1">
          <Suspense fallback={<PageSkeleton />}>
            <Gate>{children}</Gate>
          </Suspense>
        </main>
      </div>
    </ToastProvider>
  );
}

async function Nav() {
  const settings = await getSettings();
  return <AdminNav siteName={settings.siteName} />;
}

/** Re-checks the session server-side; the proxy guard is the first line. */
async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="h-9 w-48 animate-pulse rounded-full bg-sf" />
      <div className="mt-8 h-64 animate-pulse rounded-card bg-sf" />
    </div>
  );
}
