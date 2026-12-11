# Rangkai

A bilingual (Bahasa Indonesia / English) content and digital-product site with
an admin CMS and built-in Google AdSense readiness tools. Built with Next.js
(App Router, Cache Components), Tailwind CSS v4, next-intl and next-themes, and
deployed on Vercel.

> Status: **Phase 7 — Tests and quality.** Phase 8 is launch prep. A full setup and deploy guide arrives in Phase 8.

## Local development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000 — you are redirected to `/id` or `/en` based on your
browser language. Picking a language in the nav stores a cookie that wins on
later visits.

## Database

Postgres via Drizzle ORM. Locally any Postgres 16 works; on Vercel use Neon
from the Marketplace (it sets `DATABASE_URL`).

```bash
pnpm db:migrate   # apply migrations in drizzle/
pnpm db:seed      # example content; safe to re-run, never overwrites edits
pnpm db:generate  # after changing src/lib/db/schema.ts
```

On Vercel set the Build Command to `pnpm db:migrate && pnpm build` so each
deploy applies pending migrations (Neon gives every Preview its own branch).

## Admin sign-in

`/admin` uses Auth.js with Google and/or GitHub OAuth. Only emails listed in
`ADMIN_EMAILS` can sign in; the list is re-checked on every admin request, so
removing an email locks that person out immediately. Turn on two-factor
authentication for the account you sign in with.

## Scripts

| Script                                   | What it does                                      |
| ---------------------------------------- | ------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Next.js                                           |
| `pnpm lint`                              | ESLint (flat config, Next + Prettier)             |
| `pnpm typecheck`                         | Generate route types and run `tsc`                |
| `pnpm format` / `pnpm format:check`      | Prettier with the Tailwind class sorter           |
| `pnpm check:contrast`                    | Checks every design-token colour pair for WCAG AA |

## Admin CMS

Sign in at `/admin`. The sidebar has:

- **Articles:** bilingual Tiptap editor. Drafts need only the Indonesian
  title. Publishing needs a body, and alt text on every image and on the
  cover. A future publish date schedules the article. English is optional.
- **Products:** table with type filter and search (both in the URL), plus a
  New/Edit drawer. Publishing needs the Indonesian name, a numeric price and
  an `https://` checkout URL.
- **Pages:** About, Contact and the legal pages, in both languages.
- **Brand and settings:** logo, name, taglines, brand colour (white text on it
  must reach 4.5:1), heading font, default language and theme, socials,
  GA4 ID and the Search Console tag.

Saving expires the matching cache tags, so the public pages show the change
on their next request without a deploy.

Images are converted to WebP (max 2000px wide) and stored in **Vercel Blob**
(`BLOB_READ_WRITE_TOKEN`, set when you add a Blob store to the project).
Without a token, local development writes to `.uploads/` instead; on Vercel
uploads fail with a clear message until Blob is connected.

## Ad placeholders

Ad slots render nothing until AdSense is approved and a slot has an ad unit ID.
To see the reserved slots while developing, they show automatically under
`pnpm dev`; for a production build run both `build` and `start` with
`AD_PLACEHOLDERS=1`. Never set it on Vercel Production.

## AdSense

- **Ad slots** (`/admin/ad-slots`): switch each slot on or off and set its ad
  unit ID. Positions are fixed in code, so forbidden placements (above the hero,
  above an article's H1, between price and buy button, on legal pages…) can't
  be created. Changes apply on the next request, no deploy needed.
- **Readiness** (`/admin/readiness`): 11 checks, run on demand and daily at
  02:00 UTC by Vercel Cron (`vercel.json` → `/api/cron/readiness`, which needs
  `Authorization: Bearer $CRON_SECRET`; Vercel adds it when `CRON_SECRET` is
  set). Word-count thresholds are our own guardrails, not Google rules.
  "Request AdSense review" unlocks only when every blocking check passes.
- **Publisher ID** is set on the readiness page. It drives the AdSense script
  and `google-adsense-account` meta tag on every public page, and `/ads.txt`.
- **Consent**: with consent on, Google consent mode starts as denied for
  EEA/UK/Swiss visitors. Publish a GDPR message in AdSense › Privacy &
  messaging; the AdSense tag then shows Google's certified CMP.
- **Speed check**: set `PSI_API_KEY` to measure with PageSpeed Insights, or
  have CI post Lighthouse numbers:
  `curl -X POST $SITE/api/readiness/speed -H "authorization: Bearer $CRON_SECRET" -H "content-type: application/json" -d '{"lcpMs":1800,"cls":0.02}'`
- On a protected Preview deployment the checker can't fetch the live pages; it
  says so in the result and falls back to what the code guarantees.
- Also generated: `/sitemap.xml` (both languages, hreflang alternates),
  `/robots.txt` and brand-colour Open Graph images.

## Dashboard

`/admin` reads our own `events` table (no invented numbers; it shows a notice until events exist).

- **Range:** 7D / 30D / 90D, with an optional comparison to the previous period of the same length. Days are counted in Asia/Jakarta time.
- **Visitors** are unique per day: the tracker sends a hash with a salt that rotates daily, so a person can't be linked across days. No IP addresses are stored.
- **Avg. engaged time** comes from `engagement` events: the tracker counts time the tab is visible and sends it when the page is hidden or left (1 s minimum, capped at 30 min).
- **Article → product CTR:** visitors who read an article and then viewed a product or clicked buy the same day.
- **Export CSV:** `/api/admin/export?range=30` (admin only), one row per day.
- **Ad revenue** isn't pulled from AdSense; the card says "Not live" before approval and points to AdSense after.

### Optional Google connectors

Set these in Vercel to fill the Search Console and GA4 panels (otherwise they show a "Connect" empty state). Settings → Integrations shows which are connected.

- `GOOGLE_SERVICE_ACCOUNT_JSON`: the full JSON key of a Google Cloud service account with the Analytics Data API and Search Console API enabled.
- `GA4_PROPERTY_ID`: the numeric property ID; add the service account's email as a Viewer on the GA4 property.
- `SEARCH_CONSOLE_SITE`: e.g. `sc-domain:example.com` or `https://example.com/`; add the service account's email as a user on the property.

## Tests

| Command         | What it runs                                                                                                                                                                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`     | Vitest unit tests: validation, readiness rules, ads.txt, ad placement, HTML sanitising, brand contrast, analytics helpers                                                                                                                          |
| `pnpm test:e2e` | Playwright against a production build: language and theme switching, article → product → checkout redirect, admin product create/publish with validation errors, ad slot toggle, and axe (WCAG 2.1 AA) on public and admin pages in light and dark |
| `pnpm lhci`     | Lighthouse CI, mobile, on the homepage, an article, a product and the catalog. Fails below 90 performance or 95 accessibility, or LCP ≥ 2.5 s / CLS ≥ 0.1                                                                                          |

E2E and Lighthouse need a seeded database and a build made against it. Use a separate database, because the admin specs create products and toggle ad slots:

```bash
createdb rangkai_e2e
DATABASE_URL=postgresql://…/rangkai_e2e pnpm db:migrate
DATABASE_URL=postgresql://…/rangkai_e2e pnpm db:seed
DATABASE_URL=postgresql://…/rangkai_e2e NEXT_PUBLIC_SITE_URL=http://localhost:3200 pnpm build
E2E_DATABASE_URL=postgresql://…/rangkai_e2e pnpm test:e2e
```

Playwright starts `next start` on port 3200 with `AD_PLACEHOLDERS=1` and signs an admin session cookie with `AUTH_SECRET` for the first `ADMIN_EMAILS` address (no OAuth needed).

**CI** (`.github/workflows/ci.yml`) runs on every push and pull request: lint, types, formatting, the contrast check and unit tests; then a job with a throwaway Postgres that migrates, seeds, builds, runs Playwright and Lighthouse CI, and uploads the reports as an artifact. Make the `CI` checks required on `main` in GitHub's branch protection so failing builds can't merge.

**Speed for the readiness check:** `.github/workflows/lighthouse-production.yml` measures the live site weekly and posts LCP/CLS to `/api/readiness/speed`. It runs once you set the repository variable `PRODUCTION_URL` (and optionally `LHCI_PATHS`, e.g. `/id,/id/guides/my-post`) and the secret `CRON_SECRET` (the same value as in Vercel).

## Screenshots

`node scripts/screenshot.mjs http://localhost:3000 docs/screenshots/<folder>`
captures the public templates in both languages, themes and devices
(needs Playwright).

## Layout

- `src/app/[locale]/` — public site (root layout per locale)
- `src/i18n/` — locale routing, navigation helpers, request config
- `src/app/admin/` — admin area (separate root layout, English only)
- `src/proxy.ts` — locale redirects and the `/admin` session gate (Next 16's renamed middleware)
- `src/lib/db/` — Drizzle schema, client, cache tags and typed queries
- `src/lib/auth/` — Auth.js config, allowlist and server-side guards
- `scripts/seed.ts` — example content
- `src/components/ui/` — design-system primitives
- `src/components/site/` — PillNav, Footer and other public components
- `src/app/admin/(cms)/` — admin pages behind the sidebar layout
- `src/components/admin/` — editor, drawer, form fields and uploads
- `src/lib/actions/admin.ts` — admin server actions (session re-check, Zod, cache tags)
- `src/lib/validation/admin.ts` — form rules shared by the browser and the server
- `src/lib/brand/color.ts` — contrast maths and brand-colour tokens
- `src/components/{home,article,product}/` — page-specific components
- `src/lib/adsense/` — ad placement rules (article layout planner, slot gating)
- `src/lib/analytics/`, `src/app/api/track`, `src/app/api/go` — first-party page views and buy-click redirects
- `messages/` — UI strings for `id` and `en`
