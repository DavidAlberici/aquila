# Agent Instructions (`aquila-first`)

## Repository Zones
1. **`protocol/` & `SET-UP.md` (Pure Protocol Docs):** Unversioned folder holding the active Aquila `0.7.20261228` markdown specifications, templates, skills, and Flow presets (historical releases are preserved via Git tags such as `v0.1.20261114`, `v0.2.20261125`, `v0.3.20261129`, `v0.4.20261130`, `v0.4.2026113002`, `v0.5.20261218`, and `v0.6.20261226`). Edited directly when evolving the Aquila standard. Keep `protocol/skills/` and `.agent/skills/` in exact parity for every Aquila skill.
2. **`packages/aquila-command-center/` (Visualizer, Governance Linter & Tooling Tests):** Standalone React **Aquila Command Center** (CTO Topology Dashboard, Purposes & Use Cases with Personas, optional Flow & Queues view, Informational Slice & Capability Pages, Governance & DB Atlas, Diagram Plugin API, single-file `aquila-map.html` generator, CLI linter) plus the `npm test` suite covering the scanner and the `aquila-read` / `aquila-flow` scripts.
3. **`agentic-development/` (Private Project Metadata, git-ignored):** Aspirations, session summaries, accounts, mathom, temporal experiments, `TODO.md`, and this repo's own optional Aquila Flow (`aquila-flow.md` + `queues/`).
4. **`aquila-user.local.md` (git-ignored):** Optional local human profile read only by interactive chats.

---

## Aquila Architecture (`0.7.20261228` — Aquila Core + Aquila Flow)

Any Aquila-governed target repository uses **Aquila Core** (`protocol/aquila-rules.md`): deterministic YAML frontmatter contracts (`Purposes -> Optional Use Cases -> Capabilities`, optional `aquila-personas/`) with four canonical context layers enforced by `aquila-read`. Repositories may additionally install the optional **Aquila Flow** Way of Working (`agentic-development/aquila-flow.md`, per-agent `agentic-development/queues/`, the shared `queues/human/` HITL inbox, and the `aquila-step.mjs` Mailman).

1. **Default Role in Interactive Chats:**
   - When working on an Aquila-governed repository (unless explicitly asked to run the queue via `aquila-flow` / `aquila-cteo`, or to edit protocol/tooling directly in `protocol/` or `packages/aquila-command-center/`), check for `aquila-user.local.md`: route open-ended requests to its `default_skill` (`aquila-product` or `aquila-cto`) and adapt tone and detail to `profile` / `detail_level`; without it, act as **Aquila CTO** following `.agent/skills/aquila-cto/SKILL.md`.
   - **Deterministic Context & Blindfold:** Load only your layer via `node .agent/skills/aquila-read/scripts/read-context.mjs --layer <product|personas|architecture|box:<name>>` (default `architecture`; drill down with `--slices` / `--use-cases` when `mode: level-1`; add `--interactive` only in human chats). NEVER read or edit internal code of boxes outside your layer. Verify writes with `layer-guard.mjs --verify-git --layer <layer>`.
   - **Output (CTO):** Own `aquila-purposes.md` (outcome-only) alongside Slice designs; in Flow repos, queue `type: work-order` envelopes into `agentic-development/queues/cteo/pending/`, process `proposal` / `bug-report` envelopes from `queues/cto/`, and help unblock `queues/human/pending/` (highlighting items whose `audience` matches the user's profile).

2. **Scheduled / Background Execution (Flow repos only):**
   - Ticks run `node .agent/skills/aquila-flow/scripts/aquila-step.mjs <agent> --runner <cli>` (or `--prepare` / `--finalize` in IDE schedulers); the Mailman owns every queue move, lock, circuit breaker, and commit.
   - `aquila-cteo` executes feature branches, tests, migrations, and glue only inside the isolated `<repo-cteo>` worktree, solely owns `-plan.md` locks, and preserves strict YAML frontmatter + mandatory H2 skeletons and per-box `policy`.
   - **Headless Immunity:** background runs never read `aquila-user.local.md`.
