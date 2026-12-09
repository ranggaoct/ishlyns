# Rangkai

A bilingual (Bahasa Indonesia / English) content and digital-product site with
an admin CMS and built-in Google AdSense readiness tools. Built with Next.js
(App Router, Cache Components), Tailwind CSS v4, next-intl and next-themes, and
deployed on Vercel.

> Status: **Phase 1 — scaffold.** Later phases add the database, admin, AdSense
> tooling, dashboard and tests. A full setup and deploy guide arrives in Phase 8.

## Local development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000 — you are redirected to `/id` or `/en` based on your
browser language. Picking a language in the nav stores a cookie that wins on
later visits.

## Scripts

| Script                                   | What it does                                      |
| ---------------------------------------- | ------------------------------------------------- |
| `pnpm dev` / `pnpm build` / `pnpm start` | Next.js                                           |
| `pnpm lint`                              | ESLint (flat config, Next + Prettier)             |
| `pnpm typecheck`                         | Generate route types and run `tsc`                |
| `pnpm format` / `pnpm format:check`      | Prettier with the Tailwind class sorter           |
| `pnpm check:contrast`                    | Checks every design-token colour pair for WCAG AA |

## Layout

- `src/app/[locale]/` — public site (root layout per locale)
- `src/i18n/` — locale routing, navigation helpers, request config
- `src/proxy.ts` — locale detection and redirects (Next 16's renamed middleware)
- `src/components/ui/` — design-system primitives
- `src/components/site/` — PillNav, Footer and other public components
- `messages/` — UI strings for `id` and `en`
