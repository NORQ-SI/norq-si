# NORQ.SI

**Intelligence. Executed on demand.** A full-stack platform where customers describe what they need, receive a complimentary AI preliminary assessment, submit the project for professional review, receive a custom proposal, and pay securely before execution begins.

- Customer journey: landing composer → workspace with structured assessment (+ limited refinements) → project submission → confirmation + reference → magic-link access → proposal review/acceptance → Stripe Checkout → progress, messages, deliverables, receipts.
- Staff: role-protected admin (overview, projects, customers, quotes with versions, payments, team, settings), internal notes, audit log, status history, deliverable uploads.

See `CLAUDE.md` for conventions and business rules.

## Quick start (no credentials needed)

```bash
pnpm install
cp .env.example .env.local        # then set NORQ_BOOTSTRAP_ADMIN_EMAILS=you@example.com
pnpm dev
```

With nothing configured, development runs on **clearly labelled development adapters**:

| Integration | Not configured in development | Not configured in production |
| --- | --- | --- |
| Database | Local JSON store in `.data/` | App refuses to start DB work (fails closed) |
| AI assessments | “Development sample · AI not configured” assessment | Assessment disabled; customers can still submit |
| Email | Captured at `/dev/outbox`, not sent | Not sent, logged as `skipped` |
| Payments | `/dev/checkout/…` simulator, labelled, no money moves | Online payment disabled |
| Rate limiting | In-memory | In-memory (configure Upstash for multi-instance) |
| Customer uploads | Disabled | Disabled until scanning is configured |

Sign in at `/sign-in` with an address listed in `NORQ_BOOTSTRAP_ADMIN_EMAILS`; open the link from `/dev/outbox` to become an administrator.

## Configuring real integrations

All variables are documented in [`.env.example`](.env.example).

1. **Supabase** – create a project, then apply `supabase/migrations/` (`supabase link && supabase db push`, or run the SQL in the SQL editor). It creates all tables, constraints, indexes, `updated_at` triggers, deny-by-default RLS and the private `norq-private` storage bucket. `supabase/seed.sql` is **development seed data only**. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
2. **AI** – set `NORQ_AI_MODEL` to a current AI Gateway model id that supports structured output, plus `AI_GATEWAY_API_KEY` (on Vercel, OIDC works without a key). Tune `NORQ_PREVIEW_MAX_REFINEMENTS`, `NORQ_PROMPT_MAX_CHARS`, `NORQ_RATE_PREVIEW_PER_HOUR`.
3. **Stripe (test mode)** – set `STRIPE_SECRET_KEY=sk_test_…`. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook` and copy the `whsec_…` into `STRIPE_WEBHOOK_SECRET`. In the dashboard, subscribe the endpoint `https://<domain>/api/stripe/webhook` to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`. Live keys are refused unless `STRIPE_ALLOW_LIVE_MODE=true`.
4. **Resend** – verify the sending domain, set `RESEND_API_KEY`, `EMAIL_FROM`, optional `EMAIL_REPLY_TO`, and `NORQ_TEAM_NOTIFICATION_EMAILS`.
5. **Production hardening** – `SESSION_SECRET` (32+ chars), `UPSTASH_REDIS_REST_URL/TOKEN`, `CRON_SECRET` (daily retention cleanup via `vercel.json`).
6. **Business settings** – as an admin, open `/admin/settings` to set legal entity, contact email, address, response-time statement (optional), budget ranges, currencies, tax (off by default), quote validity, default revision/payment terms, and mark legal pages approved.

## Deployment (Vercel)

1. Import the repository into Vercel (framework: Next.js, build `pnpm build`).
2. Add the environment variables above to the Production and Preview environments. **Do not** set `NORQ_ALLOW_DEV_ADAPTERS` in any deployment.
3. Apply the Supabase migration to the production database.
4. Configure the Stripe webhook endpoint and Resend domain.
5. Point `norq.si` DNS at Vercel and set `NEXT_PUBLIC_APP_URL=https://norq.si`.

Nothing in this repository deploys, buys services, changes DNS or enables live payments automatically.

## Testing

```bash
pnpm lint && pnpm typecheck && pnpm test
PW_CHROME=/usr/bin/google-chrome pnpm test:e2e   # omit PW_CHROME if Playwright browsers are installed
```

- **Unit (Vitest, 21 tests)** – money parsing, server-side quote totals, AI schema validation, secret redaction, redirect safety, authorization rules, checkout amount binding, mismatched-amount rejection, duplicate payment/webhook idempotency, webhook signature verification.
- **E2E (Playwright, 8 tests)** – full acceptance flow on dev adapters: prompt → assessment → refinement → submission (with validation, no data loss) → admin quote → proposal acceptance → simulated checkout → verified payment → delivery → customer access; intruder gets 404 on other customers’ projects and admin; replayed/invalid links and unconfigured webhook handled; mobile landing has no horizontal overflow.
- Not covered by automated tests: real AI provider output, real Stripe test-mode checkout and webhooks, real Resend delivery, Supabase adapter against a live database. These need credentials.

## Security notes

- Server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, Stripe, AI, Resend) are read only in `server-only` modules; nothing sensitive is `NEXT_PUBLIC_`.
- RLS is enabled and forced on every table with no anon/authenticated grants; the server mediates all access with explicit authorization (`src/lib/dal.ts`).
- Magic links and proposal links: 256-bit random, stored as HMAC hashes, expiring; magic links are single-use and require a POST confirmation (resists email link scanners).
- Project ids are UUIDs; references are random (`NQ-XXXX-XXXX`), not sequential. Unauthorized access returns 404.
- Payment amounts come only from stored quote versions; sessions are bound to project, quote version and customer email via metadata and verified on webhook (amount, currency, version).
- Rate limits on previews, submissions, sign-in, checkout and messages. Prompts are stripped of control characters and obvious secrets before reaching the model. Logs redact emails, keys and bearer tokens.
- AI engine has no tools, data access or code execution; user text is wrapped as untrusted data; output is schema-validated and rendered as plain text.
- File downloads go through an authorized route and short-lived signed URLs; customer uploads stay disabled until malware scanning/quarantine is configured (`NORQ_FILE_SCANNING_CONFIGURED`).
- Security headers (HSTS, nosniff, frame-deny, referrer policy); private routes get `noindex` + `no-store`.

## Outstanding owner decisions and credentials

- Credentials: Supabase project, AI Gateway key + model choice, Stripe test (later live) keys + webhook secret, Resend key + verified domain, Upstash Redis, `SESSION_SECRET`, `CRON_SECRET`, optional Plausible domain.
- Business: legal entity name, address, public contact email; whether to state a response time; budget ranges (if any); currencies; tax treatment (VAT) with an accountant; refund/cancellation policy; default revision and payment terms; IP ownership of deliverables; governing law.
- Legal: privacy policy and terms are drafts generated from the actual data flows and are marked as requiring business and legal review.
- Malware scanning provider before enabling customer uploads.
- Decision recorded here: authentication uses NORQ’s own passwordless magic links instead of Supabase Auth, so dev and production share one tested code path and RLS can stay deny-all. Switching to Supabase Auth later is possible behind `src/lib/auth`.
