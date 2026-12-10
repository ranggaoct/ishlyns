# Rangkai

A bilingual (Bahasa Indonesia / English) content and digital-product site with
an admin CMS and built-in Google AdSense readiness tools. Built with Next.js
(App Router, Cache Components), Tailwind CSS v4, next-intl and next-themes, and
deployed on Vercel.

> Status: **Phase 3 — public site.** Later phases add the admin CMS, AdSense tooling, dashboard
> and tests. A full setup and deploy guide arrives in Phase 8.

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

## Ad placeholders

Ad slots render nothing until AdSense is approved and a slot has an ad unit ID.
To see the reserved slots while developing, they show automatically under
`pnpm dev`; for a production build run both `build` and `start` with
`AD_PLACEHOLDERS=1`. Never set it on Vercel Production.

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
- `src/components/{home,article,product}/` — page-specific components
- `src/lib/adsense/` — ad placement rules (article layout planner, slot gating)
- `src/lib/analytics/`, `src/app/api/track`, `src/app/api/go` — first-party page views and buy-click redirects
- `messages/` — UI strings for `id` and `en`
