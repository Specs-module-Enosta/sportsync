# Local database validation — 2026-12-29

## Root cause of reported Internal server error

The existing `sportsync-backend-1` container log shows PostgreSQL error `42703`, `column "username" does not exist`, in the login identity query. The running code expects migration `0003_account_venue_completion`, while its connected database still has the previous schema.

No migration was applied to that container's configured database. Its connection configuration and `.env` files were not read or changed; it may target a remote environment. Do not run a migration there without verifying the target and obtaining authorization.

## Isolated test environment

User approved **local** testing and migration.

- Disposable container: `sportsync-account-test-pg-20261229`, PostgreSQL 18.
- Database: `sportsync_account_test`, loopback endpoint `127.0.0.1:55116`.
- No existing application containers, databases or volumes were modified.
- Local-only trust authentication, loopback-only published port, synthetic test accounts with randomly generated passwords. No production credentials or customer data.
- Drizzle's node-postgres migrator applied actual migrations 0000–0002, inserted a legacy account fixture, then applied 0003.
- Actual production routes/services/repositories use the Neon Pool driver through a test-process-only WebSocket-to-TCP bridge with a fixed loopback target. No repository runtime/database adapter was changed.
- No external SMS, PayOS or Firebase services were configured or called.

## Actual results

Command in `apps/backend/`:

```powershell
npm run build
node test-local/account-venue.integration.mjs 55116
```

**PASS: 24/24 database-backed integration checks**, zero failures:

1. Verify the database is the fresh isolated local test database.
2. Apply migrations 0000–0002 to PostgreSQL 18.
3. Reproduce missing `username` before 0003 as PostgreSQL error 42703.
4. Apply 0003; verify legacy data, phone normalization, nullable username and session version; rerunning migrations keeps exactly four migration records.

The following ten checks passed through both the real Node HTTP server and the exported Worker handler against actual PostgreSQL (20 checks):

- Legacy email and normalized phone login.
- Register username/mobile without email; reject duplicate username/mobile.
- Save/read personal profile, real reputation score and player overview.
- Auto-approve venue and atomically create three child courts.
- Reject inactive/nonexistent sport without leaving a partial venue; reject a player mutating an owner's venue.
- Reject outside-hours slot creation; create valid slots.
- Change venue hours, derive locked legacy slots, and filter public listing/detail availability with real SQL.
- Reject direct/team bookings outside current hours; guest creation route returns 404 for an authenticated owner.
- Create a team and a direct booking using actual transactions; reject double booking. Missing PayOS configuration is reported as provider-unavailable, never fake payment success.
- Reject incorrect current password; change password, invalidate two old signed sessions, reject the old password and authenticate with the new password.

Additional verification:

- `npm test`: **175/175 PASS** after adding the local driver.
- Frontend `npm run typecheck`: PASS.
- Frontend `npm run lint`: PASS.
- `node --check test-local/account-venue.integration.mjs`: PASS.
- Frontend production build with `envDir: false` and API explicitly defined as `/api`: PASS. No `.env` loaded by this build.
- Browser opened the actual local signup page: correct page title, required username and optional email. No fixture fetch interception.
- `GET http://127.0.0.1:4175/health`: 200 with the real shared application health response.

The Worker check invokes its exported handler in Node, as the repository's existing tests do; this is not a deployed Cloudflare runtime acceptance test. The local bridge exercises Pool/WebSocket database operations, not the separate Neon HTTP readiness probe.

## Local UI left running for review

```powershell
node test-local/account-venue.integration.mjs 55116 --serve-only
```

Open **http://127.0.0.1:4175/dang-ky** and register a new local account. Prefer a private browser window to keep test sessions separate from other localhost applications.

This server serves `apps/frontend/dist` and routes `/api/*` directly to the real backend with the isolated local database. It does not proxy to the old backend container. Existing real/staging accounts are not copied into this database.

The server verified the local database and all four migration records before serving. PayOS, SMS and FCM remain unconfigured. The old app at port 3000 still uses its original backend/database configuration and may continue showing the missing-column error until that database is migrated with explicit authorization.

## Reproduction and cleanup

For a fresh run, create a **new, empty disposable local PostgreSQL database**; the driver deliberately refuses to overwrite an existing one. Do not rerun its full test mode against the populated database above.

Example fresh container (choose a new name):

```powershell
docker run --detach --rm --name sportsync-account-test-fresh --publish 127.0.0.1::5432 --env POSTGRES_HOST_AUTH_METHOD=trust --env POSTGRES_DB=sportsync_account_test postgres:18
docker port sportsync-account-test-fresh 5432/tcp
```

Use the returned loopback port as the driver's argument. The driver never reads `.env` or `DATABASE_URL` from the environment.

When local review is finished, stop the `--serve-only` process and then stop **only the test container**:

```powershell
docker stop sportsync-account-test-pg-20261229
```

It was created with `--rm`; stopping it removes its disposable test data. Do not stop or remove existing application containers or volumes.

## Follow-up: requested Docker restart and migration

- Restarted only the explicitly requested existing application containers: `sportsync-backend-1` and `sportsync-frontend-1`.
- Verified `GET http://localhost:3000/api/health` returns 200 with `{ "status": "ok", "service": "sportsync-backend" }`.
- Target classification inside the existing backend confirmed **remote Neon**, not the disposable local PostgreSQL database. No database URL, username, password or secret was printed.
- Migration against that configured Neon database is paused pending explicit confirmation of the remote target, because the preceding authorization was for **local testing** only. The local database is already migrated; restarting containers alone does not update the remote schema.

## Configured Neon migration subsequently authorized and completed

On 2026-12-29 the user explicitly selected the database **currently configured** in the Docker backend, after being informed that it is remote Neon.

- Ran `docker exec sportsync-backend-1 npm run db:migrate`: **PASS**, “migrations applied successfully”.
- Read-only schema verification: `users.username`, `users.auth_version` (default 0), nullable `users.email`, `venues.open_time` (default 00:00), and `venues.close_time` (default 24:00) all exist as expected.
- Existing migration history remains intact; its recorded row count is **22**, not the four records in the newly created local database. No history reset or schema baseline replacement was performed.
- `GET http://localhost:3000/api/health/ready`: **200**, `{"status":"ok","database":"connected"}`.
- A randomly generated nonexistent login identifier/password sent through the actual frontend proxy returns **401** with the normal invalid-credentials message, rather than the earlier missing-column **500**. No real customer password was requested, used, or printed.
- The migration emitted a pg SSL-mode future-compatibility warning; no SSL settings were weakened or changed.
- No commit, push, deployment, `.env` edit or credential output.
