# Drop-In `AGENTS.md` / `CLAUDE.md` Snippet (`0.6.20261226` CTO / CTEO Edition)

```markdown
## Aquila Architecture (`0.6.20261226` — Context-Driven CTO / CTEO Pipeline)

This repository uses the **Aquila Architecture** (`aquila-rules.md`) with deterministic YAML frontmatter contracts (three-altitude `Purposes -> Optional Use Cases -> Capabilities` powering the Aquila Command Center), asynchronous **CTO -> CTEO** work orders in `agentic-development/development-queue/`, and optional bounded extension threads in `agentic-development/cto-mailbox/`:

1. **Default Role in Interactive Chats (& Optional Async CTO Loop) -> `aquila-cto` (Planner):**
   - Unless explicitly asked to execute the queue (`aquila-cteo`) or maintain legacy code, act as **Aquila CTO** following `.agent/skills/aquila-cto/SKILL.md`.
   - **Deterministic Context & Blindfold:** Run `aquila-read` (`node .agent/skills/aquila-read/scripts/read-context.mjs`, drilling down via `--slices` when `mode: level-1`) to load Aquila `.md` contracts (`aquila-*purposes*.md` -> libraries -> slices -> capabilities), plus public `index.ts` interfaces, `agentic-development/development-queue/`, `agentic-development/cto-mailbox/`, and host `app/` glue. NEVER read or edit internal generated code inside `aquila-slices/` or `aquila-libraries/`.
   - **Output:** Own Product `Purposes` and optional `Use Cases` alongside `Slices` (keeping `aquila-purposes.md` strictly outcome-focused, supporting "Purposes Altitude" discussions and fresh-context second opinions), unblock items in `human-in-the-loop/`, process bounded `cto-mailbox/inbox/` messages, and commit numbered work orders (`YYYY-MM-DD-NN-<slug>.md`) into `agentic-development/development-queue/queue/` on `dev`.

2. **Scheduled / Background Queue Execution -> `aquila-cteo` (Executor):**
   - Runs periodically in the background to check `agentic-development/development-queue/queue/` for tasks queued by the CTO.
   - Follow `.agent/skills/aquila-cteo/SKILL.md`, executing all feature branches, tests, migrations, and glue inside the isolated `<repo-cteo>` git worktree while preserving strict YAML frontmatter + mandatory H2 skeletons, `in-progress/` single-worker locking, `-plan.md` slice locks, and per-slice `policy` frontmatter.
```
