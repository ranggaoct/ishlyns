import { Suspense } from "react";
import { AdminThemeToggle } from "@/components/admin/admin-theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonoLabel } from "@/components/ui/mono-label";
import { signOut } from "@/lib/auth";
import { requireAdmin } from "@/lib/auth/guard";

export const metadata = { title: "Dashboard" };

// Phase 2 placeholder: proves the session gate. The full admin shell and
// dashboard arrive in Phases 4 and 6.
export default function AdminHome() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <div className="flex items-center justify-between">
        <div>
          <MonoLabel>Rangkai admin</MonoLabel>
          <h1 className="mt-1 text-3xl font-semibold">Dashboard</h1>
        </div>
        <AdminThemeToggle />
      </div>
      <Suspense fallback={<Card className="mt-8 h-28 animate-pulse" />}>
        <SignedIn />
      </Suspense>
    </main>
  );
}

async function SignedIn() {
  const admin = await requireAdmin();
  return (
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
  );
}
