# Local Docker image builds

- Date: 2026-12-22
- Branch: `fix/docker-esbuild-install`
- Base branch: `develop`

## Summary

- Built separate local images: `sportsync-frontend:local` and
  `sportsync-backend:local`.
- Changed frontend `Dockerfile` to use `npm ci --foreground-scripts` because
  esbuild's postinstall intermittently failed with `ETXTBSY` during Docker
  builds. No application source or deployment configuration changed.

## Files changed

- `Dockerfile`
- `reports/tasks/2026-12-22-docker-images-local.md`

## Verification

- Frontend: `npm ci`, `npm run lint`, `npm run build`, and `docker build` passed.
- Backend: `docker build` passed without source changes.
- Temporary frontend container served `/` with HTTP 200.
- Temporary backend container returned JSON health status from `/health`.
- Both temporary test containers were stopped. Images remain local; neither
  image was pushed at the time of the initial build.
- Persistent local containers `sportsync-frontend-local` (127.0.0.1:3000)
  and `sportsync-backend-local` (127.0.0.1:8080) were started and both
  reported Docker health status `healthy`. Frontend returned HTTP 200 and
  backend `/health` returned `status: ok`.

## Limitations

- Frontend image was built with `VITE_API_URL=http://localhost:8080` for local
  browser access to the separately run backend container. That URL is embedded
  at build time and is not suitable for remote users.
- An earlier parallel Docker build failed due to `esbuild ETXTBSY` (frontend)
  and `npm ci ECONNRESET` (backend); the sequential builds above succeeded.
- Frontend Dockerfile fix remains on this task branch; it was not merged into
  `develop` or `main`.
