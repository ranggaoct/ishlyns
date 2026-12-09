/** Parses ADMIN_EMAILS ("a@x.com, b@y.com") into a normalised set. */
export function parseAllowlist(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(/[,\s]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.includes("@")),
  );
}

export function isAllowed(
  email: string | null | undefined,
  allowlist: Set<string>,
): boolean {
  return Boolean(email) && allowlist.has(email!.trim().toLowerCase());
}
