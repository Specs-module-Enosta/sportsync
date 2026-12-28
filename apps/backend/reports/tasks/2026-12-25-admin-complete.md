# Backend admin operations

Implemented the admin API module and additive migration `0010_common_justin_hammer.sql`. Added role-protected admin endpoints for overview, player locking, team visibility, transaction/refund reconciliation, trust-score appeals, review moderation, violation reports and platform settings. Added user report creation and reputation appeal submission endpoints. Added venue suspension/restore and prevented suspended venues from bypassing suspension through owner edits.

Checks: `npm run lint` pass, `npm test` 114/114 pass, `npx wrangler deploy --dry-run --env staging` pass. No database migration or seed was run. Branch: `feat/admin-complete`.
