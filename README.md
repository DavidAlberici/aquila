# Aquila (`aquila-first`)

**Aquila** is a markdown-driven architectural and agentic-delegation framework for organizing software into isolated, nestable **black-box vertical slices** (`aquila-slices/`) and **libraries** (`aquila-libraries/`)—reusable across **both greenfield repositories and existing/legacy codebases** (Strangler-Fig style).

## Versioning Standard

Aquila uses `<major>.<minor>.<YYYYMMDD>` (semver with `YYYYMMDD` date as patch, without time):
- [`0.1.20261114`](./versions/0.1.20261114/) *(Latest)* — Reusable cross-repo specification with `Project Stack Adapter`, flat-disk / unlimited logical slice nesting (`Parent` / `Children`), top-down intentional `Capabilities`, explicit family communication boundaries, per-slice `Agent Policy` presets (`fully-automated` default, `migration-gated`, `plan-gated`, `locked`) + custom instructions, and recursive `slice-agent` / `library-agent` skills.
- [`0.0.20261102`](./versions/0.0.20261102/) — Preserved origin specification, orchestration skill, and reference slice/capability `.md` examples.

---

## Core Concepts (`0.1.20261114`)

1. **Intentional Top-Down Hierarchy (Slices & Capabilities):**
   - **Slices (`aquila-slices/<name>/`)** are black-box ownership boundaries (isolated code, isolated 5-letter DB table prefix, strict public interface, and family-only communication: *Parent <-> Child* and *Siblings*).
   - Slices live **flat on disk** (`aquila-slices/<name>/`) while supporting **unlimited logical nesting** via `Parent` / `Children` metadata in their `.md` contracts.
   - **Capabilities (`capabilities/<slug>.md`)** are the **final intentional description** right above executable code. Both humans and AI read top-down: `Slice .md` -> `Capability .md` (or delegated child `Slice .md`) -> code.

2. **Configurable Per-Slice AI Delegation (`Agent Policy`):**
   - Every slice configures how much autonomy AI agents have inside that box (defaulting to **`fully-automated`** when omitted).
   - Presets (`fully-automated`, `migration-gated`, `plan-gated`, `locked`) pair with freeform **Custom Instructions** per slice—keeping active features 100% autonomous while protecting sensitive boxes (users, billing, live documents) behind human approval gates.

3. **Blindfolded Orchestrator & Recursive Subagents:**
   - The human interacts exclusively with the **Main Orchestrator**, which manages host-framework glue code and reads only Aquila `.md` contracts and exported public interfaces.
   - Internal inspection and implementation are delegated to isolated `slice-agent` / `library-agent` subagents (parallel reads, sequential bottom-up writes, and `AWAITING_HUMAN_APPROVAL` bubbling).

---

## Repository Structure

```text
aquila-first/
├── README.md
└── versions/
    ├── 0.0.20261102/
    │   ├── aquila-rules.md
    │   ├── skills/
    │   │   └── aquila-orchestrate-slice/SKILL.md
    │   └── examples/
    │       ├── aquila-slice-tenant_manager.md
    │       ├── capability-tenant_and_document_lookup_interface.md
    │       └── aquila-slice-tenant_prequalification.md
    └── 0.1.20261114/
        ├── aquila-rules.md
        ├── AGENTS-snippet.md
        ├── templates/
        │   ├── aquila-slice-template.md
        │   ├── capability-template.md
        │   └── aquila-library-template.md
        └── skills/
            ├── aquila-orchestrate-slice/SKILL.md
            └── aquila-orchestrate-library/SKILL.md
```

## Adopting `0.1.20261114` in Any Repo (Old or New)

1. Copy [`versions/0.1.20261114/aquila-rules.md`](./versions/0.1.20261114/aquila-rules.md) to the root of your target repository and configure `## 0. Project Stack Adapter` at the top.
2. Create `aquila-slices/` and `aquila-libraries/` at the repository root.
3. Add [`versions/0.1.20261114/AGENTS-snippet.md`](./versions/0.1.20261114/AGENTS-snippet.md) to your repository's `AGENTS.md` / `CLAUDE.md`.
4. Copy the skills from [`versions/0.1.20261114/skills/`](./versions/0.1.20261114/skills/) into `.agent/skills/`.
