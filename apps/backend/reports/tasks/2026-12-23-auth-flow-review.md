# Auth flow review

- Request: Review the authentication flow, run the CLI test flow, and report bugs shown by the CLI.
- Outcome: Routed authentication and user database access through `withDb`, wired `GET /users/:id` through `requireAuth` and the auth-aware controller, and added tests for unauthenticated access and invalid sign-in input.
- Branch: `feature/users-auth-api` (development base: `develop`).
- Changed files: `src/app.ts`, `src/middlewares/auth.ts`, `src/middlewares/cors.ts`, `src/middlewares/error-handler.ts`, `src/modules/auth/auth.controller.ts`, `src/modules/auth/auth.middleware.ts` (removed), `src/modules/auth/auth.repository.ts`, `src/modules/users/users.controller.ts`, `src/modules/users/users.routes.ts`, `test/app.test.mjs`.
- Checks: `npm.cmd test` passed; TypeScript build passed as part of the test script; 12 tests passed, 0 failed. The initial sandbox run could not connect to the local test server (`EACCES`), so the same command was rerun with approved local socket access.
- Limitations: Sign-up/sign-in against a live Neon database and cookie round-trip were not exercised because no isolated test database was set up. `src/db/schema.ts` was already deleted in the working tree; the auth repository now imports the active `src/db/schema/index.ts` entrypoint. Existing unrelated working-tree changes were preserved.
- Follow-ups: Exercise signup, sign-in, cookie validation, and role authorization against an isolated test database before release.
