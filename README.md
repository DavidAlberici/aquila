# Aquila (`aquila-first`)

**Aquila** (`0.7.20261228`) is a markdown-driven architecture and agentic-delegation framework for organizing software into isolated, nestable **black-box vertical slices** (`aquila-slices/`) and **libraries** (`aquila-libraries/`)—reusable across **both greenfield repositories and existing/legacy codebases** (Strangler-Fig style).

Aquila `0.7` is split into two clean, modular halves:

| | **Aquila Core** *(always)* | **Aquila Flow** *(optional)* |
| :--- | :--- | :--- |
| **What** | Architecture & context layers with **zero** Way-of-Working assumptions | Agentic Way of Working: per-agent queues, a shared HITL inbox, and a deterministic Mailman |
| **Files** | `aquila-rules.md`, `aquila-purposes.md` (+ optional `actors`), optional `aquila-personas/*.md`, `aquila-slices/`, `aquila-libraries/` | `agentic-development/aquila-flow.md` + `agentic-development/queues/<agent>/{pending,in-progress,done}/` + `queues/human/{pending,done}/` |
| **Tooling** | `aquila-read` (`read-context.mjs --layer product \| personas \| architecture \| box:<name>` + `layer-guard.mjs`), Aquila Command Center (`--lint`, `aquila-map.html`) | `aquila-flow` (`aquila-step.mjs` Mailman) + focused skills `aquila-product`, `aquila-cto`, `aquila-cteo`, `aquila-persona` |
| **Needs** | Nothing else: normal PRs, manual coding, or any single IDE agent | A preset (`solo-tech`, `solo-business`, `enterprise`), a `<repo-cteo>` worktree, and schedules |

## Quick Start

Follow **[`SET-UP.md`](./SET-UP.md)** (human guide, `0.6 → 0.7` upgrade guide, and a single copy-paste prompt for any coding agent: *"Set up Aquila in this repo following `<url>/SET-UP.md`"*):

- **Path 1 — Adopt Aquila Core Only (5 minutes):** `aquila-rules.md`, `aquila-slices/`, `aquila-read`, Command Center—bring your own workflow.
- **Path 2 — Add Aquila Flow:** pick a preset from [`protocol/presets/`](./protocol/presets/) (`solo-tech`, `solo-business`, `enterprise`), add an optional git-ignored `aquila-user.local.md` per founder, and schedule `aquila-step.mjs`.

## Versioning & Repository Structure (`<major>.<minor>.<YYYYMMDDXX>`)

Aquila versions follow **`<major>.<minor>.<YYYYMMDDXX>`** (`YYYY + MM + DD + XX`, where `XX` is a two-digit sequential number `01`, `02`, ... or `YYYYMMDD` when single-release). Active specifications and tooling live in clean, unversioned folders (`protocol/` and `packages/aquila-command-center/`), while historical releases are preserved via immutable Git tags (and on-demand `release/<major>.<minor>` branches if an older release ever needs a patch):

- **`0.7.20261228`** *(Current)* — Splits Aquila into **Aquila Core** (contracts, optional `aquila-personas/`, four **canonical context layers** enforced by `read-context.mjs --layer` and the new CLI-agnostic `layer-guard.mjs` git-diff/hook verifier, Command Center) and optional **Aquila Flow** (erases `cto-mailbox/`, absorbs `development-queue/` into unified per-agent `agentic-development/queues/` + a shared `human` HITL inbox, declarative `aquila-flow.md`, the zero-dependency **`aquila-step.mjs`** Mailman with `--runner` / `--prepare` / `--finalize`, a zero-token `turn > max_turns` circuit breaker, focused `aquila-product` / `aquila-cto` / `aquila-cteo` / `aquila-persona` skills, and `core-only` / `solo-tech` / `solo-business` / `enterprise` presets). Adds the git-ignored local human profile **`aquila-user.local.md`** for multi-founder teams (never read by headless loops), and a Command Center that hides the Flow tab for Core-Only repos while rendering the agent pipeline DAG, HITL inbox, and persona links for Flow repos.
- **`v0.6.20261226`** *(Git tag)* — Introduces progressive **Use Cases** inside `aquila-purposes.md` (`Purposes [Why] -> Optional Use Cases [What] -> Slices & Capabilities [How]`): unlimited Purpose nesting paired with cross-slice `use_cases` (`id`, `title`, `summary`, optional `actor` validated against optional top-level `actors`, and optional `acceptance` checklists for App Owners, QA, and `cto-mailbox` Persona drivers), `Use Case (M) <-> (N) Capability` reuse via capability `use_cases:` frontmatter, and a **single unified `own_capabilities` rule**.
- **`v0.5.20261218`** *(Git tag)* — Adds the zero-dependency deterministic contract reader skill (**`aquila-read`**, auto-switching between `mode: full` and `mode: level-1` + sublevel capability manifest with `--slices` / `--capabilities` drill-down), folds outcome-focused **Product Purposes** directly onto the **`aquila-cto`** radar, and introduces the **`cto-mailbox/`** (`inbox/`, `outbox/`, `archive/`) bounded-turn async extension hook with a `turn >= max_turns` HITL circuit breaker.
- **`v0.4.2026113002`** *(Git tag)* — Introduces `<major>.<minor>.<YYYYMMDDXX>` multi-release daily numbering and refines the **Aquila Command Center** with calm informational **Slice**, **Capability**, and **Purpose** pages, uniform hierarchical breadcrumbs, explicit Slice **Family** inspection (*Parent*, *Siblings*, *Children*), a dedicated **Execution Queue** screen, and full-scale commerce & enterprise showcases (`showcases/`).
- **`v0.4.20261130`** *(Git tag)* — Nestable **Product Purposes** (`aquila-purposes.md`, replacing flat `aquila-intentions.md`): arbitrary YAML `children` hierarchy, configurable `default_own_capabilities` + per-parent `own_capabilities` overrides, and recursive unique capability/slice rollup counts.
- **`v0.3.20261129`** *(Git tag)* — Standalone React **Aquila Command Center** (`packages/aquila-command-center/`): automatic architectural-tier CTO SVG topology map with animated dependency edges, value-traceability graph, `CTO → CTEO` execution queue explorer, Governance & DB Ownership Atlas, extensible `AquilaDiagramPlugin` API, single-file offline `aquila-map.html` generator, and unversioned `protocol/` layout.
- **`v0.2.20261125`** *(Git tag)* — Deterministically machine-parseable YAML frontmatter contracts + mandatory H2 Markdown skeletons, optional `aquila-intentions.md`, and the initial `aquila-cli` dogfood visualizer.
- **`v0.1.20261114`** *(Git tag)* — Distributed **CTO / CTEO** handoff architecture, isolated `<repo-cteo>` git worktree execution, 4-state `development-queue/`, `-plan.md` slice locks, and per-slice `policy` presets.

## Repository Map

- [`protocol/`](./protocol/) — Aquila `0.7.20261228` specifications: [`aquila-rules.md`](./protocol/aquila-rules.md) (full reference), [`aquila-rules-repo-lite.md`](./protocol/aquila-rules-repo-lite.md) (copied into target repos), [`AGENTS-snippet.md`](./protocol/AGENTS-snippet.md) (Core-Only and Core + Flow snippets), [`templates/`](./protocol/templates/), [`skills/`](./protocol/skills/), and [`presets/`](./protocol/presets/).
- [`packages/aquila-command-center/`](./packages/aquila-command-center/) — Visualizer, `aquila-map.html` generator, `--lint`, and the tooling test suite.
- [`showcases/`](./showcases/) — `mid-size-commerce` (Core + Flow `solo-business`, personas) and `big-size-enterprise` (Core + Flow `enterprise`, upstream `confluence-sync`).

---

## License

Licensed under the [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE).
