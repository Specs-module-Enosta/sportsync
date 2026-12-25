---
name: frontend
description: "Use for any Sport Sync frontend task: architecture, React/Vite, UI/design, components, APIs, state, auth/RBAC, forms, security, tests, accessibility, performance, debugging, CI/CD, Git, or documentation. This is the single entry point for all frontend work in this repository."
---

# Frontend

Use this skill as the single workflow for frontend changes. Apply only the sections relevant to the task. Follow `D:\Sportsync\AGENT_STANDARD.md` for the shared agent/report structure.

## Scope and baseline

- Inspect `package.json`, relevant `src/` files, `.github/workflows/ci.yml`, `vite.config.ts`, and `vercel.json` before planning.
- The current checked-in app uses React, TypeScript, Vite, and React Router. Inspect actual dependencies and source before using framework-specific patterns; do not assume older plain-JavaScript documentation is current.
- Do not infer product requirements from route names, UI labels, or assumptions. Ask when acceptance criteria, API contracts, role permissions, or booking/payment rules are missing.
- Reuse existing code and conventions. Do not introduce a framework, library, architecture layer, or design system without a concrete need.
- Add code under the current pages/UI/module layout and naming conventions; do not scaffold a parallel project structure or relocate unrelated files.

## Workflow: architecture and implementation

- Keep modules cohesive and dependencies explicit. Separate UI, domain decisions, and API access when the feature warrants it.
- Prefer composition and small focused components over components with many boolean modes. Keep public component APIs understandable and reuse existing components.
- For React code, follow Rules of Hooks; keep render pure; derive values instead of duplicating state; avoid effects for calculations or event-driven work. Stabilize expensive work only when profiling or clear cost justifies it.
- Keep async workflows explicit: loading, empty, error/retry, and success states. Avoid optimistic updates unless rollback behavior is defined.
- Keep business transitions and validation testable outside presentation code where practical.

## Workflow: UI, design, and accessibility

- For Figma/Subframe input, inspect the supplied design and existing UI first. Use available integrations and assets; never invent missing design details. If the design or connector is unavailable, ask for a usable reference.
- Reuse existing design tokens/components. Match hierarchy, spacing, typography, color, states, and responsive behavior without adding decorative UI that the brief does not call for.
- Use semantic HTML, labels, keyboard-operable controls, visible focus, sufficient contrast, and reduced-motion preferences. Do not communicate status by color alone.
- Verify narrow and wide layouts and, when available, inspect a real browser for visual/runtime errors.
- Forms should validate clearly, associate errors with fields, preserve entered values on recoverable failure, and avoid relying on client validation for security.

## Workflow: API, state, authentication, and security

- Read the actual API contract before implementing requests. Use the configured `VITE_API_URL`; handle network errors, non-2xx responses, and malformed data. Never hardcode production API URLs.
- Use local state for local UI and server state for remote data. Add global state/cache tooling only when real app requirements justify it; avoid duplicate sources of truth.
- Backend authorization is authoritative. Hiding controls or protecting client routes is not access control. Confirm role/permission rules rather than inventing them.
- Treat API responses, URL parameters, and user input as untrusted. Avoid unsafe HTML injection, validate at boundaries, and do not put secrets in frontend code.
- Vite `VITE_*` values are public in the built bundle. Never store secrets in `.env`, `.env.example`, or client-side environment variables.
- Do not store sensitive tokens in local storage or log credentials/personal data. Follow the backend's documented session/token model.
- For Sport Sync booking, cancellation, payment, match lifecycle, venue ownership, profile, and admin behavior, implement only documented rules; clarify missing rules first.

## Verification: tests, debugging, review, and performance

- For behavior changes, add or update focused tests when a test runner exists. Test domain transitions, validation, and important failure states—not implementation details.
- Debug from evidence: reproduce, inspect errors/network/state, identify root cause, make the smallest safe fix, and verify the original failure is gone.
- Review correctness, edge cases, error handling, accessibility, security, architecture, and performance before considering work done.
- Prefer measurement over speculative optimization. Use lazy loading/code splitting for meaningful route or bundle boundaries; avoid memoization without evidence.
- Never disable lint, remove tests, weaken CI, or suppress errors just to make a check pass.

Run the applicable checks and report their actual results: `npm ci`, `npm run lint`, tests if defined in `package.json`, and `npm run build`. For TypeScript changes also run `npm run typecheck`. If a check cannot run, state why. Never claim a check passed without running it.

## Delivery: Vite, deployment, CI, and Git

- Use ESM and Vite. Keep Node `24.x` aligned in `package.json` and GitHub Actions.
- Vercel settings: project root `./`, framework Vite, install `npm ci`, build `npm run build`, output `dist`.
- Preserve the SPA rewrite to `/index.html` for client-side deep links. Branch mapping: `staging` → staging environment, `develop` → production environment. Production branch selection (`develop`) is a Vercel Dashboard setting, not a repository-only setting.
- Keep `.env` ignored and `.env.example` safe and current. Do not add real secrets.
- For each new feature, create a task branch from `develop` before editing. Never branch a feature from `staging`.
- Branch names use `<type>/<scope>-<short-kebab-description>`, for example `feat/booking-create-flow`, `fix/auth-token-refresh`, `chore/ci-node24`, or `docs/frontend-agent-workflow`. Allowed types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.
- The shared convention also accepts `ci` and `perf`; a fullstack task must create its branch from `develop` before any edit to this repository. Never use an unrelated task branch. See `D:\Sportsync\AGENT_STANDARD.md`.
- Before creating/switching branches, inspect `git status` and the current branch. Preserve uncommitted user work: do not stash, overwrite, reset, or switch away from it without permission. If the tree is dirty or the intended base is unclear, stop and ask.
- At the end of every task, create a Markdown report at `reports/tasks/YYYY-MM-DD-<short-task-name>.md`, including documentation-only tasks. Include the request and outcome, branch/base branch, changed files, checks and actual outcomes (or reason skipped), and any known limitations or follow-up items. Do not include secrets. Give its path in the final response.
- Only when the user explicitly says **“gộp nhánh”** (or clearly requests a merge), merge the completed task branch into `develop`. Before merging, verify the target, source branch, clean working tree, and task report; run relevant checks. Do not force-push or silently resolve conflicts. If conflicts occur or checks fail, stop and report instead of guessing.
- A merge request does not imply permission to push. Push only when the user separately asks to push or the configured workflow clearly requires it.
- Commit only on explicit request: stage only task files and use `<type>(<scope>): <imperative summary>` (for example `feat(booking): add match creation flow`). Do not automatically push.
- Keep changes scoped and do not overwrite unrelated user work.
- Update relevant documentation when architecture, public behavior, environment variables, or operational steps change.
