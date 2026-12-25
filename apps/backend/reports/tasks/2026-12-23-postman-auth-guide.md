# Postman auth API guide

- Request: Provide step-by-step Postman instructions and sample requests for the auth API.
- Outcome: Verified the current routes and schemas. Fixed the auth middleware's import of a deleted `auth.constants.ts` by keeping the session cookie name local to middleware. Added Postman-ready sample payloads in the response.
- Branch: `feature/users-auth-api` (development base: `develop`).
- Changed files: `src/middlewares/auth.ts`.
- Checks: `npm.cmd run build` passed. `npm.cmd test` passed (12 tests, 0 failed).
- Limitations: No live database was used. Authenticated requests require the same running process to have `DATABASE_URL` and `AUTH_SECRET` configured. Existing seeded users use a PBKDF2 hash and uppercase `ACTIVE` status, while sign-in expects bcrypt and `Active`; use sign-up to create a test account.
- Follow-ups: If seed accounts should be usable for sign-in, update the seed hash and status representation to match the auth implementation.
