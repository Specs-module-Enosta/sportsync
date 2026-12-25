# Agent code and Git conventions

- Date: 2026-12-23
- Request/outcome: Preserve existing Hono module structure and document shared task-branch and commit naming rules. Fullstack work branches from local `develop` before backend edits; commits happen only when requested.
- Branch/base: `develop` / `develop`; no branch switch because the working tree already contained uncommitted agent configuration from earlier requests. No commit.
- Changed files: `.opencode/agents/backend.md`, `.agents/skills/backend/SKILL.md`, `docs/agent-skills.md`, and this report. Shared workspace guidance is in `D:\Sportsync\AGENT_STANDARD.md`.
- Checks: Documentation/configuration-only change; no application lint, tests, or build run.
- Limitations: Branch workflow has not been exercised in a clean fullstack session.
