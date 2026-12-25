# Frontend admin portal

Connected all static admin pages to the new admin APIs, added `AdminGuard` for `/quan-tri/*`, added the shared admin API client, and added loading, empty, error/retry and success states for each page. Existing partner approval, revenue reconciliation and admin notification pages remain intact.

Checks: `npm run typecheck` pass, `npm run lint` pass, `npm run build` pass. Not viewed in a browser. Branch: `feat/admin-complete`.
