import { connection } from "next/server";
import { AdminPage, AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonoLabel } from "@/components/ui/mono-label";
import { signOut } from "@/lib/auth";
import { requireAdmin } from "@/lib/auth/guard";

export const metadata = { title: "Dashboard" };

// Admin pages always render per request with fresh rows.
export const instant = false;

// The analytics dashboard arrives in Phase 6.
export default async function AdminHome() {
  await connection();
  const admin = await requireAdmin();
  return (
    <AdminPage>
      <AdminPageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Traffic, product clicks and the AdSense journey appear here in Phase 6."
      />
      <Card className="mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <MonoLabel>Signed in as</MonoLabel>
          <p className="mt-1 font-medium">{admin.email}</p>
        </div>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/admin/login" });
          }}
        >
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </Card>
    </AdminPage>
  );
}
