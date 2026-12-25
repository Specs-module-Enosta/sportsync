# Backend agent and skill

- Agent: `.opencode/agents/backend.md` (OpenCode subagent ID: `backend`).
- Skill: `.agents/skills/backend/SKILL.md` (skill ID: `backend`).

From the `Sportsync-backend` directory, ask the primary OpenCode agent to **use the `backend` subagent** for a backend task. The subagent loads the skill and follows its project-specific workflow. You can also load the skill directly with `@backend`.

The skill covers shared Hono API development for Node and Cloudflare Worker, Drizzle/Neon database work, validation and security, tests, Docker, CI/CD, and safe delivery. It requires checking the current code before relying on documentation and never authorizes database migrations, deployment, pushing, or merging on its own.

After every task, the backend agent creates a Markdown report in `reports/tasks/YYYY-MM-DD-<short-task-name>.md` and includes its path in the final response. The report records changed files, checks and their actual results, and any limitations.

The shared agent-file, skill, and report layout is documented at `D:\Sportsync\AGENT_STANDARD.md`.

New code follows the existing Hono/module structure. Fullstack tasks create a branch from local `develop` before editing this repository (after checking for uncommitted changes); branch names use `<type>/<scope>-<short-kebab-description>`. Commits are made only when requested and use `<type>(<scope>): <imperative summary>`.
