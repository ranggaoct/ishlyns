import "server-only";
import { createSign } from "node:crypto";

type ServiceAccount = { client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const sa = JSON.parse(raw) as Partial<ServiceAccount>;
    return sa.client_email && sa.private_key
      ? { client_email: sa.client_email, private_key: sa.private_key }
      : null;
  } catch {
    return null;
  }
}

export const hasServiceAccount = () => serviceAccount() !== null;

const b64url = (v: string | Buffer) =>
  Buffer.from(v)
    .toString("base64")
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

const tokens = new Map<string, { token: string; exp: number }>();

/**
 * OAuth access token for the service account (JWT bearer grant), cached
 * until five minutes before it expires. Returns null when not configured
 * or when Google refuses.
 */
export async function googleAccessToken(scope: string): Promise<string | null> {
  const sa = serviceAccount();
  if (!sa) return null;
  const cached = tokens.get(scope);
  if (cached && cached.exp > Date.now() + 5 * 60_000) return cached.token;

  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope,
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  let assertion: string;
  try {
    const sig = createSign("RSA-SHA256")
      .update(`${head}.${claims}`)
      .sign(sa.private_key);
    assertion = `${head}.${claims}.${b64url(sig)}`;
  } catch {
    return null;
  }
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!json.access_token) return null;
    tokens.set(scope, {
      token: json.access_token,
      exp: Date.now() + (json.expires_in ?? 3600) * 1000,
    });
    return json.access_token;
  } catch {
    return null;
  }
}
