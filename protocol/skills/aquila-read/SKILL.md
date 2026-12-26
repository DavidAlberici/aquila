---
name: aquila-read
description: >-
  Deterministic, zero-dependency Aquila contract reader (`0.6.20261226`). Loads
  `aquila-*purposes*.md` (Purposes & Use Cases), `aquila-library-*.md`,
  `aquila-slice-*.md`, and `capabilities/*.md` without touching internal source
  code—auto-switching between `mode: full` (small repos <= 100 KB) and
  `mode: level-1` + sublevel capability manifest (scaled repos), with
  `--slices`, `--capabilities`, `--use-cases`, `--frontmatter-only`, and
  `--max-kb` drill-down flags.
---

# Aquila Deterministic Contract Reader (`aquila-read`)

## Purpose & Blindfold Guarantee
`aquila-read` removes manual file discovery from **`aquila-cto`**. In a single deterministic command, it scans an Aquila repository's Markdown contracts while strictly enforcing the **Orchestrator Blindfold** (it **never** reads internal implementation code inside `aquila-slices/` or `aquila-libraries/`).

- **Small repositories (`total_bytes <= threshold`, default `100 KB`):** Emits `mode: full` with **all** Aquila contract MDs (`Purposes & Use Cases` -> `Libraries` -> `Slices` -> `Capabilities`).
- **Scaled repositories (`total_bytes > threshold`):** Emits `mode: level-1` with **Level 0 (`Purposes & Use Cases`) + Level 1 (`Libraries` + `Slices`)** plus a compact **Sublevel Manifest** listing each slice's capabilities (annotated with linked `use_cases` / `purposes`) and byte size so the CTO can drill down on demand.
- **Soft Level-Size Guardrail:** If any single level exceeds `--max-kb` (default `100 KB`) or `> 20` items, the script still returns cleanly and emits a non-blocking `warnings` entry nudging the architect to group/nest slices or trim verbose prose.

## CLI Usage

Run from the repository root (or pass `[target-repo]` / `--repo <path>`):

```bash
# 1. Default call: auto-switches between `mode: full` and `mode: level-1` + manifest
node .agent/skills/aquila-read/scripts/read-context.mjs

# 2. Drill into specific slices' capabilities (`capabilities/*.md`)
node .agent/skills/aquila-read/scripts/read-context.mjs --slices order_checkout,cart_sessions

# 3. Drill into all capabilities across slices implementing specific Use Case(s)
node .agent/skills/aquila-read/scripts/read-context.mjs --use-cases submit-house-application

# 4. Inspect specific capability contract(s) (`<slice>/<capability>`)
node .agent/skills/aquila-read/scripts/read-context.mjs --capabilities pools/investor_pools_read_queries

# 5. Ultra-compact overview (YAML frontmatter + H1/H2 headings only)
node .agent/skills/aquila-read/scripts/read-context.mjs --frontmatter-only

# 6. Override auto-switch / warning threshold (in KB, default 100)
node .agent/skills/aquila-read/scripts/read-context.mjs --max-kb 120
```

## CTO Workflow Pattern
1. Run `aquila-read` (no flags) at the start of an interactive session or async CTO loop tick.
2. Check `mode` in the YAML header:
   - `mode: full` -> every contract MD is already in context.
   - `mode: level-1` -> inspect `# SUBLEVEL MANIFEST` and invoke `--slices <slice1,slice2>`, `--use-cases <uc1,uc2>`, or `--capabilities <slice/cap>` only for the boxes relevant to the current task.
3. Address any `warnings` opportunistically when refactoring oversized levels.
