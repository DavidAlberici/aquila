# Aquila (`aquila-first`)

**Aquila** (`0.6.20261226`) is a markdown-driven architectural and agentic-delegation framework for organizing software into isolated, nestable **black-box vertical slices** (`aquila-slices/`) and **libraries** (`aquila-libraries/`)—reusable across **both greenfield repositories and existing/legacy codebases** (Strangler-Fig style).

## Quick Start

Follow **[`SET-UP.md`](./SET-UP.md)** (human guide, `0.5 → 0.6` upgrade steps, & single copy-paste prompt for any coding agent: *"Set up Aquila in this repo following `<url>/SET-UP.md`"*) to bootstrap Aquila `0.6.20261226`, configure the background `aquila-cteo` executor, and generate the interactive **Aquila Command Center** (`aquila-map.html`).

## Versioning & Repository Structure (`<major>.<minor>.<YYYYMMDDXX>`)

Aquila versions follow **`<major>.<minor>.<YYYYMMDDXX>`** (`YYYY + MM + DD + XX`, where `XX` is a two-digit sequential number `01`, `02`, ... or `YYYYMMDD` when single-release). Active specifications and tooling live directly in clean, unversioned folders (`protocol/` and `packages/aquila-command-center/`), while historical releases are preserved via immutable Git tags (and on-demand `release/<major>.<minor>` branches if an older release ever needs a patch):

- **`0.6.20261226`** *(Current)* — Introduces progressive **Use Cases** inside `aquila-purposes.md` (`Purposes [Why] -> Optional Use Cases [What] -> Slices & Capabilities [How]`): unlimited Purpose nesting paired with cross-slice `use_cases` (`id`, `title`, `summary`, optional `actor` validated against optional top-level `actors`, and optional `acceptance` checklists for App Owners, QA, and `cto-mailbox` Persona drivers), `Use Case (M) <-> (N) Capability` reuse via capability `use_cases:` frontmatter, and a **single unified `own_capabilities` rule** (Day-1 bare leaf Purposes default to `true` for zero-ceremony adoption; Purposes with `children` or `use_cases` default to `false` and fail the linter on direct capability `purposes:` links).
- **`v0.5.20261218`** *(Git tag)* — Adds the zero-dependency deterministic contract reader skill (**`aquila-read`**, auto-switching between `mode: full` and `mode: level-1` + sublevel capability manifest with `--slices` / `--capabilities` drill-down), folds outcome-focused **Product Purposes** directly onto the **`aquila-cto`** radar (dropping standalone CPO agent/loop assumptions and renaming the Command Center screen to **Purposes**), and introduces the **`cto-mailbox/`** (`inbox/`, `outbox/`, `archive/`) bounded-turn async extension hook with a `turn >= max_turns` HITL circuit breaker.
- **`v0.4.2026113002`** *(Git tag)* — Introduces `<major>.<minor>.<YYYYMMDDXX>` multi-release daily numbering and refines the **Aquila Command Center** with calm informational **Slice**, **Capability**, and **Purpose** pages, uniform hierarchical breadcrumbs, explicit Slice **Family** inspection (*Parent*, *Siblings*, *Children*), a dedicated **Execution Queue** screen, and full-scale commerce & enterprise showcases (`showcases/`).
- **`v0.4.20261130`** *(Git tag)* — Nestable **Product Purposes** (`aquila-purposes.md`, replacing flat `aquila-intentions.md`): arbitrary YAML `children` hierarchy, configurable `default_own_capabilities` + per-parent `own_capabilities` overrides, and recursive unique capability/slice rollup counts.
- **`v0.3.20261129`** *(Git tag)* — Standalone React **Aquila Command Center** (`packages/aquila-command-center/`): automatic architectural-tier CTO SVG topology map with animated dependency edges, value-traceability graph, `CTO → CTEO` execution queue explorer, Governance & DB Ownership Atlas, extensible `AquilaDiagramPlugin` API, single-file offline `aquila-map.html` generator, and unversioned `protocol/` layout.
- **`v0.2.20261125`** *(Git tag)* — Deterministically machine-parseable YAML frontmatter contracts + mandatory H2 Markdown skeletons, optional `aquila-intentions.md`, and the initial `aquila-cli` dogfood visualizer.
- **`v0.1.20261114`** *(Git tag)* — Distributed **CTO / CTEO** handoff architecture, isolated `<repo-cteo>` git worktree execution, 4-state `development-queue/`, `-plan.md` slice locks, and per-slice `policy` presets.

---

## Adopting Aquila (`0.6.20261226`) in Any Repo (Old or New)

1. Copy [`protocol/aquila-rules-repo-lite.md`](./protocol/aquila-rules-repo-lite.md) to `<repo>/aquila-rules.md` and fill out `## 1. Project Stack Adapter`.
2. Create `aquila-slices/`, `aquila-libraries/`, `agentic-development/development-queue/{queue,in-progress,completed,human-in-the-loop}/`, and `agentic-development/cto-mailbox/{inbox,outbox,archive}/` in `<repo>` (plus an optional root `aquila-purposes.md` from [`protocol/templates/aquila-purposes-template.md`](./protocol/templates/aquila-purposes-template.md)).
3. Create the isolated CTEO git worktree once: `git -C <repo> worktree add --detach <repo-cteo> dev` (linking `node_modules` and dev `.env` files).
4. Add [`protocol/AGENTS-snippet.md`](./protocol/AGENTS-snippet.md) to `<repo>/AGENTS.md` and copy [`protocol/skills/`](./protocol/skills/) (`aquila-read`, `aquila-cto`, and `aquila-cteo`) into `<repo>/.agent/skills/`.
5. Set up **`aquila-cteo` to run in the background** (e.g., via your agent's recurring scheduler or a 10-minute cron) so it continuously checks `agentic-development/development-queue/queue/` for new work orders queued by the **CTO** and executes them autonomously inside `<repo-cteo>`.
6. Generate or serve the **Aquila Command Center** (`aquila-map.html` or `--dev`) via [`packages/aquila-command-center/`](./packages/aquila-command-center/).

---

## License

Licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE).
