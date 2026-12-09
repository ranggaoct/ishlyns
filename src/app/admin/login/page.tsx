import { Suspense } from "react";
import { AdminThemeToggle } from "@/components/admin/admin-theme-toggle";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MonoLabel } from "@/components/ui/mono-label";
import { providerList } from "@/lib/auth";
import { safeCallback } from "@/lib/auth/callback";
import { signInWith } from "./actions";

export const metadata = { title: "Sign in" };

const errors: Record<string, string> = {
  AccessDenied:
    "That account isn't on the admin list. Sign in with an email listed in ADMIN_EMAILS.",
  Configuration:
    "Sign-in isn't configured correctly. Check the AUTH_* environment variables.",
  Verification: "The sign-in link has expired. Try again.",
};

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="grid min-h-dvh place-items-center dot-grid px-4 py-16">
      <div className="absolute top-4 right-4">
        <AdminThemeToggle />
      </div>
      <Card
        tone="plain"
        className="w-full max-w-sm p-8 shadow-xl shadow-black/5"
      >
        <MonoLabel>Rangkai admin</MonoLabel>
        <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
        <p className="mt-2 text-[15px] text-mu">
          Only allow-listed accounts can sign in. Use an account with two-factor
          authentication turned on.
        </p>
        <Suspense fallback={<div className="mt-6 h-11" />}>
          <LoginForm searchParams={searchParams} />
        </Suspense>
      </Card>
    </main>
  );
}

async function LoginForm({
  searchParams,
}: {
  searchParams: PageProps<"/admin/login">["searchParams"];
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const callbackUrl = safeCallback(params.callbackUrl);

  return (
    <>
      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-erb px-3.5 py-2.5 text-sm text-er"
        >
          {errors[error] ?? "Sign-in failed. Try again."}
        </p>
      )}
      {providerList.length === 0 ? (
        <p className="mt-6 rounded-xl bg-wab px-3.5 py-2.5 text-sm text-wa">
          No sign-in provider is configured. Set AUTH_GOOGLE_ID and
          AUTH_GOOGLE_SECRET (or AUTH_GITHUB_ID and AUTH_GITHUB_SECRET).
        </p>
      ) : (
        <div className="mt-6 space-y-2.5">
          {providerList.map((p) => (
            <form key={p.id} action={signInWith}>
              <input type="hidden" name="provider" value={p.id} />
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
              <button
                type="submit"
                className={buttonClasses({
                  variant: "dark",
                  className: "w-full",
                })}
              >
                Continue with {p.name}
              </button>
            </form>
          ))}
        </div>
      )}
    </>
  );
}
