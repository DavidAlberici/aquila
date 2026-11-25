# Aquila (`aquila-first`)

**Aquila** is a markdown-driven architectural and agentic-delegation framework for organizing software into isolated, nestable **black-box vertical slices** (`aquila-slices/`) and **libraries** (`aquila-libraries/`)—reusable across **both greenfield repositories and existing/legacy codebases** (Strangler-Fig style).

## Versioning Standard (`<major>.<minor>.<YYYYMMDD>`)

- [`0.1.20261114`](./versions/0.1.20261114/) *(Latest)* — Distributed **CTO / CTEO** handoff architecture: lightweight repo contract (`aquila-rules-repo-lite.md`), interactive planner skill (`aquila-cto`), scheduled background executor skill (`aquila-cteo`) running in an isolated git worktree, 4-state `development-queue/` (`queue`, `in-progress`, `completed`, `human-in-the-loop`), flat-disk / unlimited logical slice nesting (`Parent` / `Children`), top-down `Capabilities`, `-plan.md` slice locks, and per-slice `Agent Policy`.
- [`0.0.20261102`](./versions/0.0.20261102/) — Preserved origin specification, orchestration skill, and reference slice/capability `.md` examples.

---

## Adopting `0.1.20261114` in Any Repo (Old or New)

1. Copy [`versions/0.1.20261114/aquila-rules-repo-lite.md`](./versions/0.1.20261114/aquila-rules-repo-lite.md) to `<repo>/aquila-rules.md` and fill out `## 1. Project Stack Adapter`.
2. Create `aquila-slices/`, `aquila-libraries/`, and `agentic-development/development-queue/{queue,in-progress,completed,human-in-the-loop}/` in `<repo>`.
3. Create the isolated CTEO git worktree once: `git -C <repo> worktree add --detach <repo-cteo> dev` (linking `node_modules` and dev `.env` files).
4. Add [`versions/0.1.20261114/AGENTS-snippet.md`](./versions/0.1.20261114/AGENTS-snippet.md) to `<repo>/AGENTS.md` and copy [`versions/0.1.20261114/skills/`](./versions/0.1.20261114/skills/) (`aquila-cto` and `aquila-cteo`) into `<repo>/.agent/skills/`.
5. Set up **`aquila-cteo` to run in the background** (e.g., via your agent's recurring scheduler or a 10-minute cron) so it continuously checks `agentic-development/development-queue/queue/` for new work orders queued by the **CTO** and executes them autonomously inside `<repo-cteo>`.
