# Aquila (`aquila-first`)

**Aquila** is a markdown-driven architectural and agentic-delegation framework for building software out of isolated, nestable **black-box vertical slices** and **libraries**—designed to be dropped into **both brand-new repositories and existing/legacy codebases** (Strangler-Fig style).

## Core Ideas

1. **Intentional Top-Down Hierarchy (Slices & Capabilities):**
   - **Slices (`aquila-slices/<name>/`)** are black-box ownership boundaries (isolated code, isolated 5-letter DB table prefix, explicit public interface, and strict family-only communication: *Parent <-> Child* and *Siblings*).
   - Slices live **flat on disk** (`aquila-slices/<name>/`) while supporting **unlimited logical nesting** via `Parent` / `Children` metadata in their `.md` contracts.
   - **Capabilities (`capabilities/<slug>.md`)** are the **final intentional description** right above executable code. Anyone—human or AI—reads top-down: `Slice .md` -> `Capability .md` (or delegated child `Slice .md`) -> code.

2. **Configurable Per-Slice AI Delegation (`Agent Policy`):**
   - Every slice is its own world and declares how much autonomy AI agents have inside it (defaulting to **`fully-automated`** when omitted).
   - Built-in presets (`fully-automated`, `migration-gated`, `plan-gated`, `locked`) combine with freeform **Custom Instructions** per slice—letting fast-moving features stay 100% autonomous while critical slices (auth, billing, live user documents) enforce human approval gates.

3. **Blindfolded Orchestrator & Recursive `slice-agent`s:**
   - The human talks exclusively to the **Main Orchestrator**, which manages host-framework glue code and reads only Aquila `.md` contracts and exported public interfaces.
   - Internal inspection and coding are delegated to isolated `slice-agent`s (which can query family `slice-agent`s in parallel for reads, execute sequentially bottom-up for writes, and bubble `AWAITING_HUMAN_APPROVAL` gates up to the Orchestrator).

---

## Repository Contents

```text
aquila-first/
├── README.md
├── spec/
│   ├── aquila-rules.md                 # Generalized v0.1 Aquila specification (stack-adaptable, old & new repos)
│   └── AGENTS-snippet.md               # Drop-in governance block for any repo's AGENTS.md / CLAUDE.md
├── templates/
│   ├── aquila-slice-template.md        # Starter template for aquila-slice-<name>.md
│   ├── capability-template.md          # Starter template for capabilities/<slug>.md
│   └── aquila-library-template.md      # Starter template for aquila-library-<name>.md
├── skills/
│   └── aquila-orchestrate-slice/
│       └── SKILL.md                    # Reusable agent skill for orchestrating slices with Agent Policy support
└── archive/
    └── v0.0-linba-origin/              # Exact preserved snapshot of the original v0.0 Aquila files & examples
        ├── aquila-rules.v0.0.md
        ├── aquila-rules-v0.1-proposal-raw.md
        ├── aquila-orchestrate-slice-SKILL.v0.0.md
        └── examples/
            ├── aquila-slice-tenant_manager.md
            ├── capability-tenant_and_document_lookup_interface.md
            └── aquila-slice-tenant_prequalification.md
```

## Quick Start: Adopting Aquila in Any Repo (Old or New)

1. Copy [`spec/aquila-rules.md`](./spec/aquila-rules.md) to the root of your target repository and fill in the **Project Stack Adapter** section at the top (framework glue folder, test command, DB migration tool).
2. Create empty `aquila-slices/` and `aquila-libraries/` directories at the root of your repository.
3. Paste [`spec/AGENTS-snippet.md`](./spec/AGENTS-snippet.md) into your repository's `AGENTS.md` (protecting any existing legacy folders while routing all new work through Aquila).
4. Copy [`skills/aquila-orchestrate-slice/`](./skills/aquila-orchestrate-slice/) into `.agent/skills/aquila-orchestrate-slice/`.
