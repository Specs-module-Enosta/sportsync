# Backend player operations module

Added `src/modules/player/` mounted at `/players` with overview, teams, team detail, history, skills (read/update), check-in token and attendance, waitlist join/leave/remove, bookings and SOS request endpoints. All routes need a signed `PLAYER` session and trusted Origin on writes. Added additive table `urgent_player_requests` with migration `0012_pale_tiger_shark.sql` and tests in `test/player-operations.test.mjs`.

Checks: `npm run lint` pass, `npm test` pass (124/124), `npm run build` pass, `npx wrangler deploy --dry-run --env staging` pass. Migration `0012` applied with `npm run db:migrate` on 2026-12-26. Live API test on the Docker stack (127.0.0.1:8080) passed: auth 401/403 guards, overview, teams, history, skills read/save, check-in token and attendance, waitlist join/leave/remove, bookings, SOS create/list/close. Test data was removed after the run. Branch: `feat/player-complete`. Full report: `.reports/features/player-operations/report.md`.
