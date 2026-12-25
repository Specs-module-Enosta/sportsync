# Signup role selection — 2026-12-24

Request: choose player or venue owner during registration; owner gets booking
management rights immediately after signup. On existing uncommitted
`feat/booking-match-payment-flow` from local `develop`, changed
`src/pages/public/SignUp.tsx`, `src/lib/auth-api.ts`, `README.md`, and this
report. The radio group submits `PLAYER` or `VENUE_OWNER`; navigation follows
the returned server role. The existing Vietnamese URL and copy remain.

Checks: lint, typecheck, build passed. Browser showed both options and
selection switched to owner. `git diff --check` passed (line-ending warnings).
No live signup was possible: the existing Compose backend is unhealthy, and
no confirmed nonproduction DB was provided. Signup does not create a venue;
an owner sees an empty booking list until a venue is associated. No commit,
push, or deploy.
