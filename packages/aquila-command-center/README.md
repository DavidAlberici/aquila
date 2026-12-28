# `aquila-command-center` (`0.7.20261228`)

Zero-lock-in React **Aquila Command Center**, single-file HTML generator, and zero-dependency governance linter for any **Aquila `0.7.20261228`** repository—**Core-Only** or **Core + Flow**.

Cleanly fenced inside `packages/aquila-command-center/` away from the pure Markdown protocol in [`../../protocol/`](../../protocol/).

## Screens & Navigation

Includes hash-synced **`← Back` / `→ Forward` navigation** (browser Back/Forward, `Alt+Left`/`Alt+Right`, and deep links even in offline `file://` `aquila-map.html` exports) plus uniform hierarchical breadcrumbs (`CTO → Slice → Capability` and `Purposes → Purpose`):

1. **CTO Dashboard (`TOPOLOGY`)** — Automatic DAG / architectural-tier SVG topology of Host Glue, Vertical Slices (`aquila-slices/`), and Horizontal Libraries (`aquila-libraries/`) with animated dependency edges, Dark/Light theme, search/filter, and a live contract, capability, and database schema inspector.
2. **Purposes, Use Cases, Personas & Purpose Pages (`#purposes`, `#purpose/<id>?uc=<ucId>`)** — Three-altitude Product Purposes tree (`aquila-purposes.md`) with search, Actor and **Persona** filters; each **Purpose Page** shows its hierarchy, **Use Cases** (`actor` badges, `acceptance` checklists, and the **personas verifying them** via `focus_use_cases` or matching `actor`), a **Personas** section (Profile & Goals + Verification Heuristics from `aquila-personas/*.md`), Enabling Capabilities, and an interactive traceability graph.
3. **Flow & Queues (`#queue`) — only when Aquila Flow is installed** — Agent Pipeline DAG from `agentic-development/aquila-flow.md` (each agent's `id`, bound Core `layer` badge, `can_message` arrows, feedback loops, escalation edges, and live `pending` / `in-progress` / `done` counts), the shared **`queues/human/` HITL Inbox** with `audience` (`product | tech | any`) and `reason` pills, per-agent and per-state filters, and a detail drawer with the full envelope (`from → to`, `thread_id`, `turn / max_turns`, targets, `depends_on`), the whole thread timeline, and the Markdown body. **Core-Only repositories hide this tab entirely.** Legacy `0.6` `development-queue/` folders are rendered as a synthesized `cteo` + `human` view with a migration banner.
4. **Informational Slice & Capability Pages (`Overview` & `Internals`)** — Document-style pages (`#slice/<name>`, `#capability/<slice>/<slug>`) with Basics, Capabilities, Family (*Parent*, *Siblings*, *Children*), Enabled Use Cases & Purposes, DB schemas, NFRs, YAML frontmatter, and symbol call boundaries.
5. **Governance & DB Atlas** — Live Aquila `0.7.20261228` linter status plus a side-by-side isolated database namespace atlas.
6. **Extensible Diagram Plugin Slot (`src/plugins/`)** — Optional `AquilaDiagramPlugin` registry for downstream domain diagrams.

## Linter Coverage (`--lint`)

- **Core:** `parent`/`children` symmetry, family-only `calls`, symbol export parity, unique `<5-char>_` prefixes, mandatory H2 headings, global Purpose/Use Case ID uniqueness, `actors` validation, and the unified `own_capabilities` rule.
- **Personas (optional):** required `persona` / `title` / `summary`, slug = filename, `summary <= 300`, mandatory H2s, `actor` ∈ `actors`, valid `focus_use_cases`, and leaked slice/library/DB names (`PERSONA_LEAKS_TECHNICAL_NAME`).
- **Flow (only when `agentic-development/queues/` or `aquila-flow.md` exists):** `aquila-flow.md` roster validation, queue envelope linting (`id`, `from`, `to`, `type`, `thread_id`, `turn`, `max_turns`, `created_at`, `cteo` build fields, `human` triage fields, `can_message` permissions), valid queue folders/states, `concurrency: 1`, pending circuit-breaker and `policy-locked` warnings.
- **Core-Only:** zero Flow errors or warnings. **Legacy `0.6`:** `LEGACY_FLOW_LAYOUT` migration hint.

## Quick Start

```bash
cd packages/aquila-command-center
npm install

# Generate a self-contained offline aquila-map.html for any Aquila repository:
node ./bin/aquila-command-center.mjs <path/to/repo> --out aquila-map.html

# Live Vite dev server with instant contract rescanning:
node ./bin/aquila-command-center.mjs <path/to/repo> --dev

# Zero-dependency Aquila governance linter (add --json for CI):
node ./bin/aquila-command-center.mjs <path/to/repo> --lint

# Package checks: scanner + aquila-read / aquila-flow tooling tests, typecheck, SPA build
npm test && npm run typecheck && npm run build
```

Because Vite compiles React + CSS into an inlined IIFE template (`dist/template.html`), the generated `aquila-map.html` opens directly over `file://` in any browser with zero CORS errors and zero external CDN dependencies.
