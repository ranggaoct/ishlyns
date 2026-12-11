// Checks the environment before a build. On a Vercel production build a
// missing required value fails the build with a clear message; everywhere
// else problems are printed as warnings.
//   node scripts/check-env.mjs            (run by the Vercel build command)
//   node scripts/check-env.mjs --strict   (treat this run as production)
// Values are never printed.

const env = process.env;
const strict =
  process.argv.includes("--strict") || env.VERCEL_ENV === "production";
const errors = [];
const warnings = [];
const has = (k) => Boolean(env[k]?.trim());

for (const [key, why] of [
  ["DATABASE_URL", "the database (add Neon from the Vercel Marketplace)"],
  ["AUTH_SECRET", "admin sessions (generate with: npx auth secret)"],
  ["ADMIN_EMAILS", "who may sign in to /admin"],
  ["CRON_SECRET", "the daily AdSense readiness check (any long random string)"],
])
  if (!has(key)) errors.push(`${key} is missing: needed for ${why}.`);

if (has("AUTH_SECRET") && env.AUTH_SECRET.trim().length < 32)
  errors.push(
    "AUTH_SECRET is too short: use at least 32 characters (npx auth secret).",
  );

if (has("ADMIN_EMAILS") && !/[^\s,]+@[^\s,]+/.test(env.ADMIN_EMAILS))
  errors.push("ADMIN_EMAILS has no email address in it.");

const google = has("AUTH_GOOGLE_ID") && has("AUTH_GOOGLE_SECRET");
const github = has("AUTH_GITHUB_ID") && has("AUTH_GITHUB_SECRET");
if (!google && !github)
  errors.push(
    "No sign-in provider: set AUTH_GOOGLE_ID + AUTH_GOOGLE_SECRET, or AUTH_GITHUB_ID + AUTH_GITHUB_SECRET.",
  );
for (const p of ["GOOGLE", "GITHUB"])
  if (has(`AUTH_${p}_ID`) !== has(`AUTH_${p}_SECRET`))
    warnings.push(`AUTH_${p}_ID and AUTH_${p}_SECRET must be set together.`);

if (!has("BLOB_READ_WRITE_TOKEN"))
  warnings.push(
    "BLOB_READ_WRITE_TOKEN is missing: image uploads won't work (connect a Vercel Blob store).",
  );

if (has("NEXT_PUBLIC_SITE_URL")) {
  const url = env.NEXT_PUBLIC_SITE_URL.trim();
  if (strict && !url.startsWith("https://"))
    errors.push("NEXT_PUBLIC_SITE_URL must start with https:// in production.");
  if (url.endsWith("/"))
    warnings.push("NEXT_PUBLIC_SITE_URL should not end with a slash.");
} else if (!has("VERCEL_PROJECT_PRODUCTION_URL")) {
  warnings.push(
    "NEXT_PUBLIC_SITE_URL is missing: set it to your domain, e.g. https://rangkai.com.",
  );
}

if (has("GA4_PROPERTY_ID") && !has("GOOGLE_SERVICE_ACCOUNT_JSON"))
  warnings.push(
    "GA4_PROPERTY_ID is set but GOOGLE_SERVICE_ACCOUNT_JSON isn't, so the GA4 panel stays empty.",
  );
if (has("SEARCH_CONSOLE_SITE") && !has("GOOGLE_SERVICE_ACCOUNT_JSON"))
  warnings.push(
    "SEARCH_CONSOLE_SITE is set but GOOGLE_SERVICE_ACCOUNT_JSON isn't, so the Search Console panel stays empty.",
  );
if (has("GOOGLE_SERVICE_ACCOUNT_JSON")) {
  try {
    const sa = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
    if (!sa.client_email || !sa.private_key) throw new Error();
  } catch {
    warnings.push(
      "GOOGLE_SERVICE_ACCOUNT_JSON isn't a valid service-account key (paste the whole JSON file).",
    );
  }
}

for (const w of warnings) console.warn(`⚠ ${w}`);
if (errors.length) {
  for (const e of errors)
    console[strict ? "error" : "warn"](`${strict ? "✖" : "⚠"} ${e}`);
  if (strict) {
    console.error(
      `\nEnvironment check failed: fix the ${errors.length} item(s) above in Vercel → Project → Settings → Environment Variables (Production), then redeploy.`,
    );
    process.exit(1);
  }
}
if (!errors.length && !warnings.length)
  console.log("✓ Environment looks complete.");
