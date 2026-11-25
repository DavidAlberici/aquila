---
slice: repo_scanner
summary: "Deterministic Node.js scanner, v0.2 governance linter, and .aquila-layout.json store for Aquila repositories."
parent: null
children: []
calls: []
libraries:
  - aquila_schema
db_prefix: null
policy:
  preset: fully-automated
  instructions:
    - "Keep YAML parsing and scanning deterministic and LLM-free; never mutate Aquila markdown contracts or queue files."
---

# Aquila Slice: `repo_scanner`

## Domain & Intent
Deterministic Node.js scanner, Aquila `0.2.20261125` governance linter, and `.aquila-layout.json` layout position store for Aquila repositories.

## Capabilities
- **Scan Aquila Repository Model** (`capabilities/scan_repository.md`) — Resolves Aquila repository paths and parses intentions, slices, capabilities, libraries, DB/NFR specs, queue work orders, sprouts, and v0.2 diagnostics.
- **Validate Aquila Governance Rules** (`capabilities/validate_governance.md`) — Runs deterministic v0.2 architecture validation on a target repository and formats concise CLI lint diagnostics.
- **Persist Canvas Layout Positions** (`capabilities/manage_canvas_layout.md`) — Reads and writes `.aquila-layout.json` in the target repository root to persist dragged slice card coordinates per canvas scope.

## Database
None (stateless local filesystem scanner; only reads/writes `.aquila-layout.json` when explicitly invoked via `manage_canvas_layout`).

## Non-Functional Requirements
- **Determinism:** Zero LLM calls; pure filesystem parsing using a zero-dependency YAML subset parser compatible with all Aquila `0.2.20261125` frontmatter constructs (port and type the parser/scanner logic from `agentic-development/temporal/visualizer-poc/scan.mjs`).
- **Monorepo Queue Discovery:** When scanning a nested Aquila package (such as `packages/aquila-cli/`), walk up to 3 ancestor directories to locate `agentic-development/development-queue/` if not present directly inside `repoRoot`.
- **Performance:** Full scan of a 50-slice repo completes in under 150ms.
