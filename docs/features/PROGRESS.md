# Feature Knowledge Base — Progress

## Goal
Build a verified Feature Knowledge Base under `docs/features/` covering all product features of the SportSync monorepo end-to-end, without changing application code, schema, migrations, APIs, or behavior.

## Constraints
- Write only inside `docs/features/` (aside from reporting proposed agent-doc changes, do not edit them).
- Do not modify or delete `docs/technical/`; reference and complement it.
- Discover features from behavior, not folder names.
- Use the 17-section feature template and evidence labels (VERIFIED / DOCUMENTED / INFERRED / UNKNOWN / NOT IMPLEMENTED / NOT VERIFIED).
- Never fabricate business rules, permissions, APIs, relationships, or benefits; record contradictions and unknowns.
- Track progress here because the root `AGENTS.md` requires `PROGRESS.md` while the task scope limits writes to `docs/features/`.

## Plan
- [x] Inspect repo layout, existing docs, routes, tests, and core modules.
- [x] Confirm scope and execution with user.
- [x] Create progress tracker.
- [ ] Verify remaining backend modules, data model, background jobs, frontend routes/guards and UX entry points.
- [ ] Finalize domain and feature inventory with IDs, paths, dependencies.
- [ ] Write `README.md`, `feature-catalog.md`, `feature-map.md`.
- [ ] Write domain overviews and all feature documents using the 17-section template.
- [ ] Write audit reports: coverage, undocumented features, documentation gaps.
- [ ] Reconcile links, statuses, counts; run markdown/path checks.
- [ ] Deliver final report.

## Working Inventory (draft, to reconcile)
Domains: Accounts & Access; Venue Discovery & Booking; Venue Owner Operations; Matches, Teams & Chat; Wallet & Payments; Partner Revenue; Trust, Reviews & Reputation; Notifications & Platform; Administration; Operations & Integrations.
