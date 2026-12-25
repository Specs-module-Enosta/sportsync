# Player profile editing — 2026-12-24

- Request: Allow an authenticated player to edit their own display name, introduction, and readiness to join a team. Sports assessment remains read-only.
- Outcome: Replaced preview-only profile and edit pages with authenticated API-backed loading, edit/save, validation, error/retry, and success states. Removed illustrative identity and local-only readiness toggle from the account menu.
- Repository: Sportsync-frontend; branch `feat/users-edit-player-profile` from local `develop` (`5565dd1`). No commit.
- Changed: `src/lib/player-profile-api.ts`, `src/pages/player/PlayerEditProfile.tsx`, `src/pages/player/PlayerProfile.tsx`, `src/ui/components/AccountMenu/AccountMenu.tsx`, `README.md`, this report.
- API dependency: Backend `GET /users/me/profile` and `PATCH /users/me/profile`, cookie credentials, body and success `{ profile: { displayName, bio, readyToPlay } }`. PATCH requires a valid trusted Origin and the server enforces PLAYER ownership.
- Checks: `npm ci` passed (0 reported vulnerabilities); `npm run lint` passed; `npm run typecheck` passed; `npm run build` passed. Initial typecheck/build failed because installed dependencies lacked the declared `qrcode.react` package; a clean lockfile install resolved this.
- Limitations: No frontend test script configured; no live database or deployed integration verified. Sports assessments and community reviews are not connected to a published-data API, so no invented rating is displayed.
