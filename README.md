# Rangkai

A bilingual (Bahasa Indonesia / English) website for guides and digital
products, with an admin CMS, first-party analytics and built-in Google AdSense
readiness tools. Checkout happens on Lynk.id, Gumroad, Whop or an affiliate
link; there is no native payment.

Built with Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS
v4, Drizzle ORM on Postgres (Neon), Auth.js, next-intl and next-themes, and
deployed on Vercel.

- **Owner guide** (writing, products, AdSense, day-to-day):
  [`docs/owner-guide.md`](docs/owner-guide.md)
- **This README:** setup, environment, deploy, AdSense application and the
  technical reference.

## Contents

1. [Run it locally](#run-it-locally)
2. [Environment variables](#environment-variables)
3. [Deploy to Vercel](#deploy-to-vercel)
4. [Custom domain](#custom-domain)
5. [Launch checklist](#launch-checklist)
6. [Applying to AdSense](#applying-to-adsense)
7. [Operations](#operations)
8. [Technical reference](#technical-reference)
9. [Tests and CI](#tests-and-ci)

## Run it locally

Needs Node 22+, pnpm 10 and Postgres 16 (any local install or Docker).

```bash
pnpm install
cp .env.example .env.local   # then fill in DATABASE_URL, AUTH_SECRET, ADMIN_EMAILS
pnpm db:migrate              # create the tables
pnpm db:seed                 # example articles, products, pages and ad slots
pnpm dev
```

Open http://localhost:3000. You're redirected to `/id` or `/en` by browser
language; choosing a language in the nav stores a cookie that wins after that.

**Admin sign-in locally:** create an OAuth app (see
[Sign-in providers](#sign-in-providers)) with the callback
`http://localhost:3000/api/auth/callback/google` (or `/github`), and put your
email in `ADMIN_EMAILS`.

## Environment variables

Set these in Vercel → Project → Settings → Environment Variables. Never commit
real values; `.env.example` lists the names only.

| Variable                                | Required    | What it's for                                                                                                                                                      |
| --------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                          | Yes         | Postgres. Set automatically when you add Neon from the Vercel Marketplace                                                                                          |
| `AUTH_SECRET`                           | Yes         | Signs admin sessions. Generate with `npx auth secret` (32+ characters)                                                                                             |
| `ADMIN_EMAILS`                          | Yes         | Comma-separated emails allowed into `/admin`                                                                                                                       |
| `AUTH_GOOGLE_ID` + `AUTH_GOOGLE_SECRET` | One pair    | Google sign-in                                                                                                                                                     |
| `AUTH_GITHUB_ID` + `AUTH_GITHUB_SECRET` | One pair    | GitHub sign-in (either or both providers)                                                                                                                          |
| `CRON_SECRET`                           | Yes         | Protects the daily readiness check. Any long random string                                                                                                         |
| `BLOB_READ_WRITE_TOKEN`                 | For uploads | Set automatically when you connect a Vercel Blob store                                                                                                             |
| `NEXT_PUBLIC_SITE_URL`                  | Recommended | Your public origin, e.g. `https://rangkai.com`, no trailing slash. Used for canonical URLs, the sitemap and robots.txt. Falls back to the Vercel production domain |
| `GOOGLE_SERVICE_ACCOUNT_JSON`           | Optional    | Service-account key for the GA4 and Search Console dashboard panels                                                                                                |
| `GA4_PROPERTY_ID`                       | Optional    | Numeric GA4 property ID (dashboard)                                                                                                                                |
| `SEARCH_CONSOLE_SITE`                   | Optional    | e.g. `sc-domain:rangkai.com` (dashboard)                                                                                                                           |
| `PSI_API_KEY`                           | Optional    | PageSpeed Insights key for the readiness speed check                                                                                                               |

The AdSense publisher ID, GA4 measurement ID (`G-…`) and Search Console
verification tag are **not** env vars: the owner edits them in the admin.

`pnpm check:env` checks your environment. The Vercel build runs it too:
on **Production** a missing required value fails the build with a list of what
to fix; on Preview it only warns.

## Deploy to Vercel

The repository includes `vercel.json`, which sets the build command
(`check:env` → migrations → essential data → `next build`) and the daily cron.
You don't need to change the build settings in the dashboard.

1. **Production branch.** Use `main` for Production and every other branch for
   Previews. In GitHub, make `main` the default branch (Settings → General).
   In Vercel → Project → Settings → Git, set the Production Branch to `main`.
2. **Import the repository** in Vercel (Add New → Project). Framework preset:
   Next.js. Leave the build and install commands empty; `vercel.json` and
   `packageManager` cover them.
3. **Database:** Project → Storage → add **Neon** (Marketplace). It sets
   `DATABASE_URL` for Production and gives each Preview its own database branch.
4. **Image storage:** Project → Storage → create a **Blob** store and connect
   it. It sets `BLOB_READ_WRITE_TOKEN`.
5. **Environment variables:** add `AUTH_SECRET`, `ADMIN_EMAILS`, `CRON_SECRET`,
   one OAuth pair and `NEXT_PUBLIC_SITE_URL` (see the table above).
6. **Deploy** (Deployments → Redeploy, or push to `main`). Each build:
   - checks the environment;
   - applies pending migrations (`pnpm db:migrate`);
   - adds missing essentials (`pnpm db:setup`): site settings, the three
     categories, draft legal pages and the default ad slots. It never
     overwrites edits and never adds example content.
7. **Sign in** at `https://<your-domain>/admin` with an allowlisted account.

**Example content (optional):** to start from the sample guides and products,
run `pnpm db:seed` once against the production database
(`vercel env pull .env.production.local`, then
`DATABASE_URL=… pnpm db:seed`). Replace or unpublish the samples before
applying to AdSense: their checkout links point to `example.com`.

**Vercel plan:** the free Hobby plan is for non-commercial use only. Move to
**Pro** before ads or product sales go live.

### Sign-in providers

- **Google:** Google Cloud Console → APIs & Services → Credentials → Create
  OAuth client ID (Web application). Authorised redirect URI:
  `https://<your-domain>/api/auth/callback/google`. Only verified Google
  emails can sign in.
- **GitHub:** GitHub → Settings → Developer settings → OAuth Apps → New.
  Callback URL: `https://<your-domain>/api/auth/callback/github`.

Turn on two-factor authentication for the account you sign in with. The
allowlist is re-checked on every admin request: removing an email from
`ADMIN_EMAILS` (and redeploying) locks that person out even with a session.

## Custom domain

1. Vercel → Project → Settings → **Domains** → Add `rangkai.com` (and
   `www.rangkai.com`, set to redirect to the apex or the other way round).
2. At your registrar, add the DNS records Vercel shows (an `A` record for the
   apex and a `CNAME` for `www`). HTTPS certificates are issued automatically.
3. Set `NEXT_PUBLIC_SITE_URL=https://rangkai.com` for Production and redeploy.
4. Add the new callback URLs to your Google/GitHub OAuth app.
5. In Google Search Console, add the domain property and paste the
   verification meta tag in **Admin → Brand and settings**, then submit
   `https://rangkai.com/sitemap.xml`.

## Launch checklist

- [ ] `main` is the Production branch; CI checks are required on `main`
      (GitHub → Settings → Branches → branch protection).
- [ ] Neon and Blob connected; required env vars set; build passes `check:env`.
- [ ] Custom domain live over HTTPS; `NEXT_PUBLIC_SITE_URL` matches it.
- [ ] OAuth callback URLs updated; you can sign in to `/admin`.
- [ ] Brand and settings: logo, site name, taglines (ID and EN), brand
      colour, contact email, socials, GA4 measurement ID.
- [ ] About, Contact, Privacy, Terms, Disclaimer and Affiliate disclosure
      written and published in both languages.
- [ ] Sample content (if seeded) replaced or unpublished; every product has a
      real `https://` checkout link.
- [ ] Search Console verified and the sitemap submitted.
- [ ] Vercel plan upgraded to Pro before monetising.
- [ ] Optional: GitHub repository variable `PRODUCTION_URL` and secret
      `CRON_SECRET` set, so the weekly Lighthouse run feeds the speed check.

## Applying to AdSense

The readiness checker (**Admin → AdSense readiness**) turns Google's
requirements and our own guardrails into 11 checks. "Request AdSense review"
stays disabled until every **blocking** check passes.

1. **Content first.** At least 20 published articles of 800+ words
   (our guardrail, not a Google rule), no indexable page under 300 words, no
   empty categories or placeholder text, and the five required pages published
   in both languages.
2. **Create the AdSense account** at adsense.google.com with your domain.
   Copy the publisher ID (`ca-pub-` + 16 digits) from Account → Settings →
   Account information.
3. **Paste it** into the Publisher ID field on the readiness page and save.
   The AdSense script and `google-adsense-account` meta tag are then on every
   public page, and `/ads.txt` is generated from the ID.
4. **Consent:** if you have visitors from the EEA, UK or Switzerland, turn on
   consent on the readiness page and publish a GDPR message in AdSense →
   Privacy & messaging (Google's certified CMP).
5. **Run the check again.** Fix anything blocking; each row has a Fix link.
6. **Request review:** click "Request AdSense review" (opens AdSense), then in
   AdSense → Sites, verify the site and request a review. Set the
   **AdSense status** on the readiness page to _Pending_.
7. **When approved:** set the status to _Approved_. In AdSense → Ads → By ad
   unit, create display ad units and paste each unit's ID into
   **Admin → Ad slots**. A slot shows ads only when AdSense is approved, the
   slot is on, it has an ad unit ID and the page passes the content rules.

Ads can never appear in forbidden positions (above or inside the hero, above
an article's H1, inside the table of contents, next to product cards, between
price and buy button, on legal, contact, admin or empty-results pages): those
slots don't exist in the code.

## Operations

- **Daily readiness check:** Vercel Cron calls `/api/cron/readiness` at 02:00
  UTC with `Authorization: Bearer $CRON_SECRET`. See it in Vercel → Project →
  Cron Jobs. "Run check again" in the admin runs it on demand.
- **Publishing:** saving in the admin refreshes the affected pages straight
  away; no redeploy needed. Scheduled articles go live at their publish time.
- **Backups:** Neon keeps point-in-time history (restore from the Neon
  console). Export newsletter subscribers from the dashboard regularly.
- **Rotating secrets:** change `AUTH_SECRET` (signs everyone out) or
  `CRON_SECRET` in Vercel and redeploy. Update `CRON_SECRET` in GitHub too if
  the Lighthouse workflow uses it.
- **Schema changes:** edit `src/lib/db/schema.ts`, run `pnpm db:generate`,
  commit the new file in `drizzle/`. The next deploy applies it.
- **Security headers:** HSTS, `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options`/`frame-ancestors` and `Permissions-Policy` are set in
  `next.config.ts`. There's no full script CSP, because AdSense and GA4 load
  from many changing Google hosts.

## Technical reference

### Scripts

| Script                                                | What it does                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| `pnpm dev` / `build` / `start`                        | Next.js                                                                         |
| `pnpm lint` / `typecheck` / `format` / `format:check` | ESLint, `next typegen` + `tsc`, Prettier                                        |
| `pnpm db:migrate`                                     | Apply migrations in `drizzle/`                                                  |
| `pnpm db:setup`                                       | Essentials only: settings, categories, draft legal pages, ad slots (idempotent) |
| `pnpm db:seed`                                        | Essentials plus example articles and products (idempotent, never overwrites)    |
| `pnpm db:generate`                                    | Create a migration after changing the schema                                    |
| `pnpm check:env`                                      | Environment check (`--strict` treats the run as production)                     |
| `pnpm check:contrast`                                 | WCAG AA check of every design-token colour pair                                 |
| `pnpm test` / `test:e2e` / `lhci`                     | Unit tests, Playwright, Lighthouse CI                                           |

### Admin CMS

- **Articles:** bilingual Tiptap editor. Drafts need only the Indonesian
  title; publishing needs a body and alt text on every image and the cover. A
  future publish date schedules the article. English is optional.
- **Products:** table with type filter and search (both in the URL) and a
  New/Edit drawer. Publishing needs the Indonesian name, a numeric price and an
  `https://` checkout URL. The buy button goes through `/api/go/[id]`, which
  logs a click and redirects (302) to the checkout.
- **Pages:** About, Contact and the legal pages, in both languages.
- **Brand and settings:** logo, name, taglines, brand colour (white text on it
  must reach 4.5:1), heading font, default language and theme, socials, GA4
  ID, Search Console tag, and API connection status.
- **Images** become WebP (max 2000px wide) in Vercel Blob. Without a token,
  local development writes to `.uploads/`.

### Dashboard

`/admin` reads first-party `events` only and never shows invented numbers.

- 7D / 30D / 90D with an optional previous-period comparison; days are counted
  in Asia/Jakarta time.
- **Visitors** are unique per day: the tracker sends a hash whose salt rotates
  daily, so a person can't be linked across days. No IP addresses are stored.
- **Avg. engaged time** counts visible-tab time per page (1 s minimum, 30 min
  cap). **Article → product CTR** counts readers who then viewed a product or
  clicked buy the same day.
- **Export CSV:** `/api/admin/export?range=30` (admin only).
- **Optional Google panels:** create a Google Cloud service account, enable
  the Analytics Data API and Search Console API, put its JSON key in
  `GOOGLE_SERVICE_ACCOUNT_JSON`, then add its email as a Viewer on the GA4
  property (`GA4_PROPERTY_ID`) and as a user on the Search Console property
  (`SEARCH_CONSOLE_SITE`).

### Ad placeholders

Slots render nothing until AdSense is approved. Under `pnpm dev` enabled slots
show as dashed placeholders; for a production build, set `AD_PLACEHOLDERS=1`
for both `build` and `start`. Never set it on Vercel Production.

### Layout

- `src/app/[locale]/`: public site (root layout per locale); `src/i18n/`: locale routing
- `src/app/admin/`: admin area (separate root layout, English); `(cms)/` holds the pages behind the sidebar
- `src/proxy.ts`: locale redirects and the `/admin` session gate (Next 16's renamed middleware)
- `src/lib/db/`: Drizzle schema, client, cache tags and typed queries
- `src/lib/auth/`: Auth.js config, allowlist and server-side guards
- `src/lib/actions/`: server actions (session re-check, Zod, cache tags)
- `src/lib/validation/`: form rules shared by browser and server
- `src/lib/adsense/`, `src/lib/readiness/`: ad placement, ads.txt and readiness rules
- `src/lib/analytics/`, `src/app/api/track`, `src/app/api/go`: first-party events and buy-click redirects
- `src/components/ui/`, `site/`, `admin/`: design-system primitives, public and admin components
- `messages/`: UI strings for `id` and `en`
- `scripts/`: seed/setup, env and contrast checks, speed reporting, screenshots

## Tests and CI

| Command         | What it runs                                                                                                                                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`     | Vitest: validation, readiness rules, ads.txt, ad placement, HTML sanitising, brand contrast, analytics helpers                                                                                                                           |
| `pnpm test:e2e` | Playwright against a production build: language and theme, article → product → checkout redirect, admin product create/publish with validation errors, ad slot toggle, and axe (WCAG 2.1 AA) on public and admin pages in light and dark |
| `pnpm lhci`     | Lighthouse CI on mobile for the homepage, an article, a product and the catalog. Fails below 90 performance or 95 accessibility, or LCP ≥ 2.5 s / CLS ≥ 0.1                                                                              |

E2E and Lighthouse need a seeded database and a build made against it. Use a
separate database, because the admin specs create products and toggle slots:

```bash
createdb rangkai_e2e
DATABASE_URL=postgresql://…/rangkai_e2e pnpm db:migrate
DATABASE_URL=postgresql://…/rangkai_e2e pnpm db:seed
DATABASE_URL=postgresql://…/rangkai_e2e NEXT_PUBLIC_SITE_URL=http://localhost:3200 pnpm build
E2E_DATABASE_URL=postgresql://…/rangkai_e2e pnpm test:e2e
```

Playwright starts `next start` on port 3200 with `AD_PLACEHOLDERS=1` and signs
an admin session cookie with `AUTH_SECRET` for the first `ADMIN_EMAILS`
address, so no OAuth is needed.

**CI** (`.github/workflows/ci.yml`) runs on every push and pull request: lint,
types, formatting, contrast and unit tests, then a job with a throwaway
Postgres that migrates, seeds, builds, runs Playwright and Lighthouse CI and
uploads the reports as an artifact.

**Weekly production speed:** `.github/workflows/lighthouse-production.yml`
measures the live site and posts LCP/CLS to `/api/readiness/speed` for the
readiness check. It runs once the repository variable `PRODUCTION_URL` (and
optionally `LHCI_PATHS`, e.g. `/id,/id/guides/my-post`) and the secret
`CRON_SECRET` are set.

**Screenshots:** `node scripts/screenshot.mjs http://localhost:3000 docs/screenshots/<folder>`.
