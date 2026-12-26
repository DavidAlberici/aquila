# `aquila-command-center` (`0.6.20261226`)

Zero-lock-in React **Aquila Command Center** & static single-file HTML generator for any **Aquila `0.6.20261226`** repository.

Cleanly fenced inside `packages/aquila-command-center/` away from the pure Markdown protocol in [`../../protocol/`](../../protocol/).

## Screens & Navigation

Includes hash-synced **`← Back` / `→ Forward` navigation** (supporting browser Back/Forward buttons, `Alt+Left`/`Alt+Right`, and deep links even in offline `file://` `aquila-map.html` exports) plus uniform hierarchical breadcrumbs (`CTO → Slice → Capability` and `Purposes → Purpose`):

1. **CTO Dashboard (`TOPOLOGY`)** — Automatic DAG / architectural-tier SVG topology of Host Glue, Vertical Slices (`aquila-slices/`), and Horizontal Libraries (`aquila-libraries/`) with animated Bezier dependency edges (`Calls`, `Called By`, `Uses Library`), Dark/Light theme toggle, search/filter bar, and a live contract, capability, and database schema inspector.
2. **Purposes, Use Cases & Dedicated Purpose Pages (`#purposes`, `#purpose/<id>?uc=<ucId>`)** — Three-altitude Product Purposes tree (`aquila-purposes.md`) with search, Actor filters, and fold/unfold controls; clicking any purpose opens its standalone **Purpose Page** (`Purposes → Purpose: <Title>`) with Purpose Hierarchy, **Use Cases** (`actor` badges + `acceptance` checklists), Enabling Capabilities, and an interactive `Purpose → Use Cases → Capabilities → Slices` (or Day-1 `Purpose → Capabilities → Slices`) traceability graph. *(Legacy `#cpo` links continue to resolve seamlessly.)*
3. **Execution Queue (`CTO → CTEO`)** — Dedicated 4-stage pipeline view (`queue/`, `in-progress/`, `human-in-the-loop/`, `completed/`) with interactive stage filtering, dependency links, and full work order Markdown inspection.
4. **Informational Slice & Capability Pages (`Overview` & `Internals`)** — Calm, document-style pages (`#slice/<name>`, `#capability/<slice>/<slug>`) highlighting Basics, Capabilities, Family (*Parent*, *Siblings*, *Children*), and Enabled Use Cases & Purposes first, with full DB column schemas, non-functional requirements, YAML frontmatter contracts, and symbol call boundaries available under `Internals`.
5. **Governance & DB Atlas** — Live Aquila `0.6.20261226` governance linter status (`family` call symmetry, unique `<5-char>_` prefixes, symbol export parity, mandatory H2 headings, global Purpose/Use Case ID uniqueness, `actors` validation, & unified `own_capabilities` enforcement) plus a side-by-side isolated database namespace atlas.
6. **Extensible Diagram Plugin Slot (`src/plugins/`)** — Optional `AquilaDiagramPlugin` registry allowing downstream repositories to mount custom domain lifecycle diagrams with 1-click cross-navigation into Slices and Purposes.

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
