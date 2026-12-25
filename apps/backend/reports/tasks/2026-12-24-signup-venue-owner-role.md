# Signup role selection — 2026-12-24

Request: allow self-registration as player or venue owner and grant the owner
their role immediately. On existing uncommitted
`feat/booking-match-payment-flow` from local `develop`, changed
`src/modules/auth/{auth.schema,auth.repository,auth.controller}.ts`,
`test/app.test.mjs`, `docs/match-payment.md`, and this report. Signup accepts
only `PLAYER`/`VENUE_OWNER`, defaults to `PLAYER` for older callers, rejects
`ADMIN` and other values, and inserts `ACTIVE` accounts with the validated
role. Existing booking handlers still check venue ownership server-side.

Checks: lint/build passed; tests 26/26 passed; Wrangler staging dry run
succeeded without deployment; `git diff --check` passed (line-ending
warnings). No live DB signup, migration, seed, or booking transaction was
attempted without a confirmed nonproduction target. Registration does not
create venues, courts, or slots. No commit, push, or deploy.
