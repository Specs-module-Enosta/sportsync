# Frontend CI/CD

## Frontend CI and image publishing

`.github/workflows/ci.yml` runs for pull requests and pushes to `develop` or `staging`, plus manual `workflow_dispatch`:

1. Install from the lockfile using `npm ci`.
2. Run ESLint, typecheck, the optional `test:ci` script, and the Vite production build.
3. Upload `dist/` as a GitHub Actions artifact.
4. On branch pushes (not pull requests) only after the frontend checks pass, build and publish the Docker image to GHCR. A manual dispatch also publishes both images unless `publish_images` is set to `false`.

Image: `ghcr.io/specs-module-enosta/sportsync-monorepo-frontend`

Tags:
- `staging` push (staging): `staging`, `sha-<short SHA>`
- `develop` push (production): `develop`, `latest`, `sha-<short SHA>`

`latest` only tracks `develop` (production); `staging` images use the `staging` tag. The Docker image serves the Vite static build through Nginx and falls back to `index.html` for client-side routes.

The image name is prefixed with `sportsync-monorepo-` so it is published as a new GHCR package owned by this monorepo repository. The older `sportsync-frontend`/`sportsync-backend` packages were linked to the previous standalone repositories and reject pushes authenticated with this repository's `GITHUB_TOKEN`.

## GitHub configuration

- The workflow uses the repository-provided `GITHUB_TOKEN`; `packages: write` is declared in workflow permissions. Confirm organization Actions policies allow GitHub Packages publishing.
- Add repository Actions Variables `VITE_API_URL` and `VITE_APP_NAME` to supply public Vite build-time values. `VITE_API_URL` is embedded in the client image and must not contain secrets.
- Pull requests run CI but never publish an image.
- Pushing to `develop`/`staging` publishes only after the matching CI job succeeds. `workflow_dispatch` inputs `publish_images` (default `true`) control whether images are published.
- The frontend has no `test:ci` script yet, so the optional test step is a no-op.

## Deployment boundary

Vercel's Git integration deploys the frontend independently of GitHub Actions:

- The Vercel project Root Directory should be `apps/frontend`. As a fallback for projects still configured with the repository root (`./`), the root `vercel.json` sets `installCommand`/`buildCommand` against `apps/frontend` and `outputDirectory` `apps/frontend/dist`, and mirrors the `/api/*` rewrites from `apps/frontend/vercel.json`.

- Pushes to `staging` create Preview deployments, with the `staging` branch
  domain at https://sportsync-frontend-staging.vercel.app/.
- Pushes to `develop` (Vercel Production Branch) create Production deployments at
  https://sportsync-frontend.vercel.app/.
- A deployment-specific Preview URL (with a random suffix) is immutable; use
  the branch domain above to see the latest Staging build.

GitHub Actions validates the frontend and publishes GHCR images, but does not
deploy either Vercel environment. Configure frontend build-time variables in
Vercel for Preview and Production as needed. Never put database credentials in
frontend variables or images.

## Vercel API proxy

`vercel.json` proxies relative `/api/*` requests to the matching backend Worker
so the client bundle works even when `VITE_API_URL` is not set at Vercel build
time (Vercel static hosting rejects POST requests to the SPA fallback with
`405 Method Not Allowed`):

- Host `sportsync-frontend.vercel.app` (Production) → `https://sportsync-backend.levanhuy06042003.workers.dev`
- Other Vercel hosts, including `sportsync-frontend-staging.vercel.app` (Staging) → `https://sportsync-backend-staging.levanhuy06042003.workers.dev`

`VITE_API_URL` still takes precedence when set to an absolute backend origin.
The proxy keeps session cookies first-party on the Vercel host. The backend
must be deployed with the same routes and with `CORS_ALLOWED_ORIGIN` set to the
exact Vercel origin used for browser requests. Preview deployment URLs with
random hosts are not in that allowlist unless configured separately.
