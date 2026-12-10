import "server-only";
import { createHash, createHmac } from "node:crypto";

const secret = () =>
  process.env.HASH_SALT_SECRET ?? process.env.AUTH_SECRET ?? "dev-only-salt";

/**
 * A salt that changes every UTC day. Hashes made with it cannot be linked
 * across days, and the raw IP is never stored.
 */
export function dailySalt(now = new Date()) {
  return createHmac("sha256", secret())
    .update(now.toISOString().slice(0, 10))
    .digest("hex");
}

export function anonymousHash(...parts: string[]) {
  return createHash("sha256")
    .update(dailySalt() + "|" + parts.join("|"))
    .digest("hex")
    .slice(0, 32);
}

export function clientIp(headers: Headers) {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "0.0.0.0"
  );
}
