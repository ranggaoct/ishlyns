import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth, isAdminEmail } from "./index";

export type Admin = {
  email: string;
  name: string | null;
  image: string | null;
};

async function currentAdmin(): Promise<Admin | null> {
  // The session check is always per request; this also stops Next from
  // trying to prerender past it (Auth.js uses crypto while decoding).
  await connection();
  const session = await auth();
  const email = session?.user?.email;
  // Re-check the allowlist on every request: removing an email from
  // ADMIN_EMAILS locks that person out even with a valid session cookie.
  if (!email || !isAdminEmail(email)) return null;
  return {
    email,
    name: session.user?.name ?? null,
    image: session.user?.image ?? null,
  };
}

/** For admin pages and layouts: redirects to the login page. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) throw new Error("Unauthorized");
  return admin;
}
