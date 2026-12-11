import { mkdirSync, writeFileSync } from "node:fs";
import { encode } from "next-auth/jwt";
import type { FullConfig } from "@playwright/test";

export const ADMIN_STATE = "tests/e2e/.auth/admin.json";

/**
 * Signs an Auth.js session cookie for the first ADMIN_EMAILS address, so
 * the admin specs skip the OAuth round trip. Uses the same AUTH_SECRET as
 * the server; nothing here works without it.
 */
export default async function globalSetup(config: FullConfig) {
  const secret = process.env.AUTH_SECRET;
  const email = process.env.ADMIN_EMAILS?.split(/[,\s]+/).find((e) =>
    e.includes("@"),
  );
  if (!secret || !email)
    throw new Error(
      "E2E needs AUTH_SECRET and ADMIN_EMAILS in the environment.",
    );

  const name = "authjs.session-token";
  const value = await encode({
    token: { email, name: "E2E admin", sub: "e2e" },
    secret,
    salt: name,
    maxAge: 2 * 60 * 60,
  });
  const { hostname } = new URL(config.projects[0].use.baseURL!);
  mkdirSync("tests/e2e/.auth", { recursive: true });
  writeFileSync(
    ADMIN_STATE,
    JSON.stringify({
      cookies: [
        {
          name,
          value,
          domain: hostname,
          path: "/",
          expires: Math.floor(Date.now() / 1000) + 2 * 60 * 60,
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    }),
  );
}
