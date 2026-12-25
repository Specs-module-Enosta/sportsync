# Auth sign-out

- Request: Add sign-out MVC logic in `src/modules/auth/`.
- Outcome: Added a `signOut` controller that expires the `sportsync_session` cookie using matching path, HTTP-only, secure, and same-site options. Registered `POST /users/signOut`; it is idempotent and returns `{ "message": "Signed out" }`.
- Branch: `feature/users-auth-api` (base: `develop`).
- Changed files: `src/modules/auth/auth.controller.ts`, `src/modules/auth/auth.routes.ts`, `src/middlewares/auth.ts`.
- Checks: `npm run lint` passed; `git diff --check` passed. Tests were not run.
- Limitations: README contains pre-existing unresolved merge markers, so API documentation was not edited. Other pre-existing working-tree changes were left untouched.
- Follow-up: Resolve the README conflict and add `/users/signOut` to its API table.
