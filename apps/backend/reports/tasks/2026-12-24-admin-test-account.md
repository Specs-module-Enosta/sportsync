# Provision ADMIN account on confirmed Neon test branch

User requested a dedicated ADMIN account for testing. Preflight found the requested email absent and the previously applied test-branch migration markers present. Created one `Active` ADMIN account with a randomly generated password stored only as a bcrypt cost-12 hash; did not run the three-account seed or touch other accounts. Verified Node API sign-in (200 plus signed cookie) and `/users/me` (200, ADMIN). The temporary provisioning script was removed; this report intentionally excludes the password and database connection details.

Repository: `Sportsync-backend`, existing `feat/booking-direct-venue-flow` branch based on local `develop`; pre-existing uncommitted direct-booking work preserved. No migration, commit, merge, push or deploy. No production/staging browser E2E. Disable/remove the test account or rotate its password after testing. Shared report: `../../../reports/tasks/2026-12-24-admin-test-account.md`.
