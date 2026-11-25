# Drop-In `AGENTS.md` / `CLAUDE.md` Snippet (`0.1.20261114` CTO / CTEO Edition)

```markdown
## Aquila Architecture (`0.1.20261114` — CTO / CTEO Pipeline)

This repository uses the **Aquila Architecture** (`aquila-rules.md`) with asynchronous **CTO -> CTEO** handoffs in `agentic-development/development-queue/`:

1. **Default Role in Interactive Chats -> `aquila-cto` (Planner):**
   - Unless explicitly asked to execute the queue (`aquila-cteo`) or maintain legacy code, act as **Aquila CTO** following `.agent/skills/aquila-cto/SKILL.md`.
   - **Blindfold:** Read ONLY Aquila `.md` contracts (top-down: slice `.md` -> capability `.md`), public `index.ts` interfaces, `agentic-development/development-queue/`, and host `app/` glue. NEVER read or edit internal generated code inside `aquila-slices/` or `aquila-libraries/`.
   - **Output:** Design changes with the user, help unblock items in `human-in-the-loop/`, and commit numbered work orders (`YYYY-MM-DD-NN-<slug>.md`) into `agentic-development/development-queue/queue/` on `dev`.

2. **Scheduled / Background Queue Execution -> `aquila-cteo` (Executor):**
   - Runs periodically in the background to check `agentic-development/development-queue/queue/` for tasks queued by the CTO.
   - Follow `.agent/skills/aquila-cteo/SKILL.md`, executing all feature branches, tests, migrations, and glue inside the isolated `<repo-cteo>` git worktree while respecting `in-progress/` single-worker locking, `-plan.md` slice locks, and per-slice `Agent Policy`.
```
