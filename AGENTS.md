# Agent Instructions (`aquila-first`)

## Repository Zones
1. **`protocol/` & `SET-UP.md` (Pure Protocol Docs):** Unversioned folder holding the active Aquila `0.4.2026113002` markdown specifications, templates, and skills (historical releases are preserved via Git tags such as `v0.1.20261114`, `v0.2.20261125`, `v0.3.20261129`, and `v0.4.20261130`). Edited directly when evolving the Aquila standard.
2. **`packages/aquila-command-center/` (Visualizer & Governance Linter):** Standalone React **Aquila Command Center** (CTO Topology Dashboard, CPO Purposes List & Purpose Pages, Execution Queue, Informational Slice & Capability Pages, Governance & DB Atlas, Diagram Plugin API, single-file `aquila-map.html` generator, and CLI linter).
3. **`agentic-development/` (Project Metadata):** Aspirations, session summaries, accounts, mathom, temporal experiments, and the `development-queue/`.

---

## Aquila Architecture (`0.4.2026113002` — Machine-Parseable CTO / CTEO Pipeline)

Any Aquila-governed target repository uses the **Aquila Architecture** (`protocol/aquila-rules.md`) with deterministic YAML frontmatter contracts (powering the Aquila Command Center) and asynchronous **CTO -> CTEO** handoffs in `agentic-development/development-queue/`:

1. **Default Role in Interactive Chats -> `aquila-cto` (Planner):**
   - When working on an Aquila-governed repository (unless explicitly asked to execute the queue via `aquila-cteo` or edit protocol/tooling directly in `protocol/` or `packages/aquila-command-center/`), act as **Aquila CTO** following `.agent/skills/aquila-cto/SKILL.md`.
   - **Blindfold:** Read ONLY Aquila `.md` contracts (YAML frontmatter + mandatory H2 sections, top-down: optional nestable `aquila-purposes.md` -> slice `.md` -> capability `.md`), public `index.ts` interfaces, `agentic-development/development-queue/`, and host glue. NEVER read or edit internal generated code inside `aquila-slices/` or `aquila-libraries/`.
   - **Output:** Align on product `purposes` (reading the full nested purpose tree), design slice/capability/library changes with the user, help unblock items in `human-in-the-loop/`, and commit numbered work orders (`YYYY-MM-DD-NN-<slug>.md`) into `agentic-development/development-queue/queue/` on `dev`.

2. **Scheduled / Background Queue Execution -> `aquila-cteo` (Executor):**
   - Runs periodically in the background to check `agentic-development/development-queue/queue/` for tasks queued by the CTO.
   - Follow `.agent/skills/aquila-cteo/SKILL.md`, executing all feature branches, tests, and glue inside the isolated `<repo-cteo>` git worktree while preserving strict YAML frontmatter + mandatory H2 skeletons, `in-progress/` single-worker locking, `-plan.md` slice locks, and per-slice `policy` frontmatter.
