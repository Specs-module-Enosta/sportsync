# Frontend CI/CD

## Frontend CI and image publishing

`.github/workflows/ci.yml` runs for pull requests and pushes to `develop` or `main`:

1. Install from the lockfile using `npm ci`.
2. Run ESLint, the optional `test:ci` script, and the Vite production build.
3. Upload `dist/` as a GitHub Actions artifact.
4. On branch pushes (not pull requests), build and publish a Docker image to GHCR.

Image: `ghcr.io/specs-module-enosta/sportsync-frontend`

Tags include the branch name, commit SHA, and `latest` on the repository's default branch. The Docker image serves the Vite static build through Nginx and falls back to `index.html` for client-side routes.

## GitHub configuration

- The workflow uses the repository-provided `GITHUB_TOKEN`; `packages: write` is declared in workflow permissions. Confirm organization Actions policies allow GitHub Packages publishing.
- Add repository Actions Variables `VITE_API_URL` and `VITE_APP_NAME` to supply public Vite build-time values. `VITE_API_URL` is embedded in the client image and must not contain secrets.
- Pull requests run CI but never publish an image.
- The repository currently has no test script, so the optional test command does not run a test suite yet.

## Deployment boundary

Vercel's Git integration deploys the frontend independently of GitHub Actions:

- Pushes to `develop` create Preview deployments, with the `develop` branch
  domain at https://sportsync-frontend-staging.vercel.app/.
- Pushes to `main` create Production deployments at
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
