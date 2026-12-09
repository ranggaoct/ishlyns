import NextAuth, { type NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import type { Provider } from "next-auth/providers";
import { isAllowed, parseAllowlist } from "./allowlist";

const allowlist = () => parseAllowlist(process.env.ADMIN_EMAILS);

export function isAdminEmail(email: string | null | undefined) {
  return isAllowed(email, allowlist());
}

/** Only providers with credentials in the environment are offered. */
const providers: Provider[] = [];
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(Google);
}
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
  providers.push(GitHub);
}

export const providerList = providers.map((p) => {
  const cfg = typeof p === "function" ? p() : p;
  return { id: cfg.id, name: cfg.name };
});

const config: NextAuthConfig = {
  providers,
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/admin/login", error: "/admin/login" },
  callbacks: {
    signIn({ account, profile, user }) {
      const email = profile?.email ?? user.email;
      // Google tells us whether the address is verified; refuse unverified.
      if (account?.provider === "google" && profile?.email_verified !== true) {
        return false;
      }
      return isAdminEmail(email);
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(config);
