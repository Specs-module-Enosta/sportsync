# Match booking/payment API — 2026-12-24

Request: implement match reservation, PayOS VietQR payment, partner approval,
cutoff/host settlement, cancellation/withdrawal and exact wallet refunds.
Outcome: shared Node/Worker API, Cron handler, additive schema/migration,
guarded three-sport seed, documentation and tests implemented; no live DB or
PayOS sandbox result is claimed.

Branch/base: `feat/booking-match-payment-flow` from local `develop`. No commit.

Changed files: `.env.example`, `README.md`, `package.json`,
`docs/match-payment.md`, `src/app.ts`, `src/worker.ts`, `src/types.ts`,
`wrangler.jsonc`, `src/middlewares/{cors,trusted-origin}.ts`,
`src/modules/auth/{auth.controller,auth.repository,auth.password}.ts`,
`src/modules/matches/{matches.routes,matches.controller,matches.service,matches.repository,matches.schema,matches.policy,payos}.ts`,
`src/db/schema/{sports,matches,bookings,payments,index}.ts`,
`src/db/migrations/0002_match_payments.sql` plus migration metadata,
`src/db/seeds/sports.ts`, `test/{app,matches}.test.mjs`, this report.

Checks: `npm ci` passed (npm audit reported four moderate advisories);
`npm run lint` passed; `npm test` passed 22/22; `npm run build` passed;
`npx wrangler deploy --dry-run --env staging` passed without deploying.
Migration SQL reviewed; **not applied**. Seed not run. No DB integration or
concurrency test and no real PayOS webhook/QR test; sandbox credentials were not
read. See `docs/match-payment.md` for contract and preflight SQL.

Follow-ups: obtain actual `sports` rows and a confirmed nonproduction DB
target/explicit migration permission; resolve active-slot duplicates before the
unique index if any; verify Neon transactions, webhook and Cron in sandbox;
reconcile extra payment events. Wallet spend, bank cash-out, venue payout and
admin settings UI are not implemented. Existing unrelated README conflict
markers remain untouched.

## Follow-up: auth session endpoint and Docker

Same uncommitted branch. Added session email in
`src/middlewares/auth.ts`/`src/types.ts` and `GET /users/me` in
`src/modules/users/users.routes.ts`; guarded sign-in, sign-up and sign-out
with trusted-origin checks in `src/modules/auth/auth.routes.ts`. Added
Node/Worker auth test in `test/app.test.mjs`; documented the auth contract.
`npm run lint`, `npm test` (23/23) and production `docker build` passed.
A temporary container served `/health` with `status: ok`, then was stopped.
`docker compose build` for the development image passed, but the *existing*
Compose backend remains unhealthy due to a pre-existing mounted
`node_modules` volume missing `@hono/node-server`; neither the volume nor
container was replaced. No migration/seed or database/PayOS/Cron
end-to-end validation without confirmed target and authorization. No commit,
push or deployment.
