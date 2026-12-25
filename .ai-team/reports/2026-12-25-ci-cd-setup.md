# CI/CD completion report

- Date: 2026-12-25
- Branch: `chore/ci-cd-complete` (from `develop`)
- Base: `develop` (`c4f510e`)

## Root cause found

The `SportSync Monorepo CI/CD` run `51724683214` passed, but `Publish Docker Images (Monorepo)` run `51724683253` failed for both images:

```text
ERROR: failed to push ghcr.io/specs-module-enosta/sportsync-backend:sha-c4f510e: denied: permission_denied: read_package
ERROR: failed to push ghcr.io/specs-module-enosta/sportsync-frontend:develop: denied: permission_denied: read_package
```

`GITHUB_TOKEN` already had `packages: write`. GHCR rejects pushes to the existing `sportsync-backend` / `sportsync-frontend` packages because they were linked to the previous standalone repositories; the monorepo repository token has no write permission on them.

Secondary issues:

- Docker images were published in a separate workflow running in parallel with CI, so an image could be pushed even when CI failed.
- Backend image only had `sha-<7>` tags (no branch / `latest`) while frontend used branch + SHA + `latest`.
- Change detection used `HEAD~1` (misses multi-commit pushes) and shallow clones for PR merge-base diffs.
- `trigger-worker-deploy` read a step-scoped secret through `env` in the step `if`; moved to job-level `env`.
- Action versions targeted the deprecated Node 20 runtime.

## Changes

- Consolidated image publishing into `.github/workflows/ci.yml` and removed `.github/workflows/publish-docker-images.yml`.
  - Publish jobs (`publish-backend`, `publish-frontend`) require successful matching CI jobs and only run on pushes or manual dispatch with `publish_images: true`; PRs never publish.
  - New GHCR package names owned by this repository:
    - `ghcr.io/specs-module-enosta/sportsync-monorepo-backend`
    - `ghcr.io/specs-module-enosta/sportsync-monorepo-frontend`
  - Both use `docker/metadata-action` with branch, `sha-<short>`, and default-branch `latest` tags, plus `labels` and GHA layer cache.
  - Scoped `packages: write` to publish jobs only; top-level stays `contents: read`.
- Improved change detection: full-history checkout, PR diff against base, push diff from `github.event.before` (fallback to all tracked files on initial push).
- Added concurrency group (cancel superseded PR runs), job `timeout-minutes`, and bumped actions to current major versions (`checkout@v5`, `setup-node@v5`, `upload-artifact@v6`, `docker/setup-buildx-action@v4`, `docker/login-action@v4`, `docker/metadata-action@v6`, `docker/build-push-action@v7`, `peter-evans/repository-dispatch@v4`).
- Updated docs: root `README.md`, `apps/frontend/docs/ci-cd.md`, `apps/backend/AGENTS.md`, `apps/backend/README.md`.
- Existing `sportsync-backend` / `sportsync-frontend` GHCR packages were not modified (token lacks `read:packages`); the new names avoid the permission conflict. They can be deleted or granted access to this repo manually later.

## Verification

- `actionlint .github/workflows/ci.yml` (v1.7.12, downloaded to temp): passed with no findings.
- YAML parsed successfully (`PyYAML`): jobs = `changes`, `backend-ci`, `frontend-ci`, `publish-backend`, `publish-frontend`, `trigger-worker-deploy`.
- `git diff --check`: passed.
- Full GitHub Actions run: **not run** — changes are local on `chore/ci-cd-complete`; nothing committed, pushed, or deployed.

## Follow-ups / manual actions

- Commit and push `chore/ci-cd-complete` (or merge to `develop`) to let GitHub Actions validate the new publish path; the first run will create the two new `sportsync-monorepo-*` GHCR packages.
- Optional: set repository Actions variables `VITE_API_URL` and `VITE_APP_NAME` (currently unset; frontend falls back to build-time defaults).
- Optional: configure secret `SPORTSYNC_DEPLOY_REPO_TOKEN`; `Specs-module-Enosta/Sportsync-deploy` currently returns 404, so Worker deployment remains external/manual until that repository exists.
