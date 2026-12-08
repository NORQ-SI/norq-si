# NORQ.SI — project conventions

@AGENTS.md

NORQ turns requests into professionally executed outcomes. Anonymous visitors get a free AI preliminary assessment, submit a project, staff send a custom quote, the customer accepts and pays via Stripe Checkout, staff deliver.

## Stack
Next.js 16 App Router (Turbopack, `proxy.ts` not middleware, Cache Components OFF on purpose), React 19, TypeScript, Tailwind CSS 4 (tokens in `src/app/globals.css`), hand-built shadcn-style primitives in `src/components/ui`, Motion, Lucide, Vercel AI SDK 7 (`generateText` + `Output.object`, `instructions`), Zod 4, Supabase Postgres + Storage, Stripe, Resend. Package manager: pnpm.

## Architecture rules
- **All authorization goes through `src/lib/dal.ts`.** Customers own projects by verified email (`customerOwnsProject`). Staff roles: `admin`, `project_manager`, `team_member` (assigned projects only). Return 404 (never 403) for "not yours".
- **Data access goes through `db()`** (`src/lib/db`). Supabase adapter in production; JSON dev store (`.data/`) only when `NODE_ENV !== production`. Keep `src/lib/db/types.ts`, `dev-store.ts` UNIQUE map and `supabase/migrations/*.sql` in sync.
- **Config only via `src/lib/env.ts`** (`env`, `features`). Unconfigured integrations are disabled in production; dev adapters (sample AI, dev outbox, simulated checkout) must be visibly labelled.
- Auth is our own passwordless magic link (`src/lib/auth`): tokens are random 256-bit, stored HMAC-hashed, single use, two-step verify (GET page → POST). Sessions are DB rows + httpOnly cookie.
- Server actions live in `src/app/actions/*` and must re-check authorization themselves.

## Business rules (do not break)
- Never hardcode prices, packages or minimums. Pricing comes only from staff-created quote versions.
- Money = integer minor units + lowercase ISO currency. Totals are computed server-side (`computeTotals`).
- Customers can only accept the **current, sent, unexpired** quote version; checkout is created only for an **accepted** version and the amount is read from the DB, never from the request.
- A project becomes `paid` only via `applyVerifiedPayment` (signed Stripe webhook or the dev simulator). Never on redirect.
- Webhooks are idempotent: `processed_events` (event id) + conditional `open→paid` update + unique "one paid payment per version" index.
- AI output must parse `assessmentSchema`; render as text only. The assessment is always labelled preliminary, never states prices or dates. System prompt: `src/lib/ai/system-prompt.ts`.
- Internal notes (`internal_notes`) are staff-only and must never be selected for customer views.
- Don't promise response times, invent policies, testimonials, logos, stats or contact details. Business facts come from admin Settings.
- Analytics: allowlisted props only (`sanitizeProps`); never prompts, contact data or files.

## Commands
`pnpm dev` · `pnpm lint` · `pnpm typecheck` · `pnpm test` (Vitest) · `PW_CHROME=/path/to/chrome pnpm test:e2e` (Playwright; builds and runs with dev adapters on :3200) · `node scripts/screenshots.mjs` (visual review).
