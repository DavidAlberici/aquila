# `aquila-command-center` (`0.4.20261130`)

Zero-lock-in React **Aquila Command Center** & static single-file HTML generator for any **Aquila `0.4.20261130`** repository.

Cleanly fenced inside `packages/aquila-command-center/` away from the pure Markdown protocol in [`../../protocol/`](../../protocol/).

## Screens

1. **CTO Dashboard (`TOPOLOGY`)** — Automatic DAG / architectural-tier SVG topology of Host Glue, Vertical Slices (`aquila-slices/`), and Horizontal Libraries (`aquila-libraries/`) with animated Bezier dependency edges (`Calls`, `Called By`, `Uses Library`), Dark/Light theme toggle, search/filter bar, and a live contract, capability, and database schema inspector.
2. **CPO Dashboard (`PURPOSES & QUEUE`)** — Nestable Product Purposes (`aquila-purposes.md` with arbitrary YAML `children` depth and `own_capabilities` rollups), interactive SVG `Purpose → Capability → Slice` value-traceability graph, and `CTO → CTEO` execution queue explorer (`agentic-development/development-queue/`).
3. **Governance & DB Atlas** — Live Aquila `0.4.20261130` governance linter status (`family` call symmetry, unique `<5-char>_` prefixes, symbol export parity, mandatory H2 headings, purpose tree uniqueness & `own_capabilities` enforcement) plus a side-by-side isolated database namespace atlas.
4. **Extensible Diagram Plugin Slot (`src/plugins/`)** — Optional `AquilaDiagramPlugin` registry allowing downstream repositories to mount custom domain lifecycle diagrams with 1-click cross-navigation into the CTO Topology and CPO Purposes.

## Quick Start

```bash
cd packages/aquila-command-center
npm install

# Generate a self-contained offline aquila-map.html for any Aquila repository:
node ./bin/aquila-command-center.mjs <path/to/repo> --out aquila-map.html

# Or launch the live Vite dev server with instant contract rescanning:
node ./bin/aquila-command-center.mjs <path/to/repo> --dev

# Or run the fast zero-dependency Aquila governance linter:
node ./bin/aquila-command-center.mjs <path/to/repo> --lint
```

Because Vite compiles React + CSS into an inlined IIFE template (`dist/template.html`), the generated `aquila-map.html` opens directly over `file://` in any browser with zero CORS errors and zero external CDN dependencies.
