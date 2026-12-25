# Frontend Agent Skill

There is one project skill: `.agents/skills/frontend/SKILL.md`.

OpenCode also provides `.opencode/agents/frontend.md` as a project-local
subagent. Ask the main agent to use the `frontend` subagent for implementation;
the subagent reads and follows the skill above. The agent and the Docker
development workflow are separate: `docker compose up --build -d` starts both
Vite and the backend dev server with hot reload, so source edits do not rebuild images.

Invoke **`frontend`** for any Sport Sync frontend work. It covers architecture, React/Vite, reusable components, UI/UX, Figma/Subframe design implementation, APIs, state, authentication/RBAC, forms, Sport Sync workflows, security, testing, accessibility, performance, debugging, CI/CD, Git, and documentation.

The skill is intentionally a single entry point; follow only the sections relevant to the task.

## Project baseline

The current repository uses React, TypeScript, Vite, and React Router. The agent must still inspect the actual code before implementing.

All agents follow the shared structure documented at `D:\Sportsync\AGENT_STANDARD.md`: agent definition, reusable skill, and task report. The frontend agent returns a report path after every task.

## Maintenance

Keep project-specific instructions in the single skill. Add a separate skill only if the team explicitly chooses to expand this one-entry-point setup.

## Git and task reports

- New feature work starts from `develop`.
- Branch format: `<type>/<scope>-<short-kebab-description>`; examples: `feat/booking-create-flow`, `fix/auth-token-refresh`.
- Code follows the repository's existing pages, UI, and import structure. Commits are made only when explicitly requested, using `<type>(<scope>): <imperative summary>`. Fullstack tasks create branches from `develop` in each affected repository before editing; see `D:\Sportsync\AGENT_STANDARD.md`.
- Every completed task produces `reports/tasks/YYYY-MM-DD-<short-task-name>.md`.
- Merge into the development base only after the user explicitly says “gộp nhánh”; never force-push or silently resolve conflicts.

The current repository's default development branch is `develop` (`origin/HEAD` points there).
