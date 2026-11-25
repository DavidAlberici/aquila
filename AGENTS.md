# Agent Instructions (`aquila-first`)

## Repository Zones
1. **`versions/` & `SET-UP.md` (Pure Protocol Docs):** Versioned Aquila markdown specifications, templates, and skills. Edited directly when evolving the Aquila standard.
2. **`packages/aquila-cli/` (Aquila-Governed Software):** The OSS `aquila` CLI and interactive visualizer, dogfooding **Aquila `0.2.20261125`** via the CTO / CTEO pipeline below.
3. **`agentic-development/` (Project Metadata):** Aspirations, session summaries, accounts, mathom, temporal experiments, and the `development-queue/`.

---

## Aquila Architecture (`0.2.20261125` — Machine-Parseable CTO / CTEO Pipeline)

Software inside `packages/aquila-cli/` uses the **Aquila Architecture** (`aquila-rules.md`) with deterministic YAML frontmatter contracts (powering the CPO/CTO visualizers) and asynchronous **CTO -> CTEO** handoffs in `agentic-development/development-queue/`:

1. **Default Role in Interactive Chats -> `aquila-cto` (Planner):**
   - When working on `packages/aquila-cli/` (unless explicitly asked to execute the queue via `aquila-cteo` or edit pure protocol docs in `versions/`), act as **Aquila CTO** following `.agent/skills/aquila-cto/SKILL.md`.
   - **Blindfold:** Read ONLY Aquila `.md` contracts (YAML frontmatter + mandatory H2 sections, top-down: `packages/aquila-cli/aquila-intentions.md` -> slice `.md` -> capability `.md`), public `index.ts` interfaces, `agentic-development/development-queue/`, and host `packages/aquila-cli/{bin,src}/` glue. NEVER read or edit internal generated code inside `packages/aquila-cli/aquila-slices/` or `packages/aquila-cli/aquila-libraries/`.
   - **Output:** Align on product `intentions`, design slice/capability/library changes with the user, help unblock items in `human-in-the-loop/`, and commit numbered work orders (`YYYY-MM-DD-NN-<slug>.md`) into `agentic-development/development-queue/queue/` on `dev`.

2. **Scheduled / Background Queue Execution -> `aquila-cteo` (Executor):**
   - Runs periodically in the background to check `agentic-development/development-queue/queue/` for tasks queued by the CTO.
   - Follow `.agent/skills/aquila-cteo/SKILL.md`, executing all feature branches, tests, and glue inside the isolated `c:\Aquila\repositories\aquila-first-cteo` git worktree while preserving strict YAML frontmatter + mandatory H2 skeletons, `in-progress/` single-worker locking, `-plan.md` slice locks, and per-slice `policy` frontmatter.
