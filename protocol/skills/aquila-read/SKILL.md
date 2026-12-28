---
name: aquila-read
description: >-
  Aquila Core deterministic, zero-dependency context reader and layer guard
  (`0.7.20261228`). `read-context.mjs --layer <product|personas|architecture|box:<name>>`
  emits exactly one canonical context layer (default `architecture`, fully
  backward-compatible with `0.6` flags `--slices`, `--use-cases`,
  `--capabilities`, `--frontmatter-only`, `--max-kb`), never reading blindfolded
  internal code and never emitting `aquila-user.local.md` without `--interactive`.
  `layer-guard.mjs` verifies writes via `--verify-git` (CLI-agnostic) or
  pre-flights tool calls via `--check-hook-stdin` (Claude Code / Gemini CLI hooks).
---

# Aquila Core Context Reader & Layer Guard (`aquila-read`)

## Purpose & Blindfold Guarantee
`aquila-read` removes manual file discovery from every agent (or human) working on an Aquila repository. It is **Aquila Core**: it works identically in a **Core-Only** repo (normal PRs, any single IDE agent) and inside the optional **Aquila Flow** pipeline.

- One shared spec (`scripts/layers-spec.mjs`) defines the four **canonical context layers**; `scripts/read-context.mjs` emits a layer's `reads`, and `scripts/layer-guard.mjs` enforces its `writes`.
- All scripts are zero-dependency Node ESM (Node 20/22+), deterministic (no timestamps, ASCII-sorted output), and never read internal code outside the requested layer.

| Layer (`--layer`) | Emits (`reads`) | Allowed `writes` | Blindfolded From |
| :--- | :--- | :--- | :--- |
| `product` | `aquila-purposes.md` | none (unless `--allow-purpose-writes`) | Slices, libraries, capabilities, DBs, host glue, code |
| `personas` | `aquila-purposes.md` + `aquila-personas/*.md` | `aquila-personas/*.md` | Slices, libraries, DBs, host glue, code |
| `architecture` *(default)* | purposes + library, slice & capability contracts (`--with-barrels` adds public `index.*`) | `aquila-purposes.md` | Internal slice/library code |
| `box:<name>[,<name>]` | `aquila-rules.md` + target box contracts & internal files + public barrels of declared `libraries` / family `calls` | Target box, migrations, host glue (`--implementation`) | Other boxes' internal code |

Optional Aquila Flow agents add outbound queue drops via `--can-message <q1,q2>` (`agentic-development/queues/<q>/pending/*.md`) and their own `pending -> in-progress -> done` moves via `--agent <id>`.

## `read-context.mjs` Usage
Run from the repository root (or pass `[target-repo]` / `--repo <path>`):

```bash
# 1. Default (= --layer architecture): auto-switches between `mode: full` (<= 100 KB) and `mode: level-1` + manifest
node .agent/skills/aquila-read/scripts/read-context.mjs

# 2. Product / personas / box layers
node .agent/skills/aquila-read/scripts/read-context.mjs --layer product
node .agent/skills/aquila-read/scripts/read-context.mjs --layer personas
node .agent/skills/aquila-read/scripts/read-context.mjs --layer box:order_checkout

# 3. Architecture drill-downs (architecture layer only)
node .agent/skills/aquila-read/scripts/read-context.mjs --slices order_checkout,cart_sessions
node .agent/skills/aquila-read/scripts/read-context.mjs --use-cases complete-verified-checkout
node .agent/skills/aquila-read/scripts/read-context.mjs --capabilities order_checkout/submit_atomic_order
node .agent/skills/aquila-read/scripts/read-context.mjs --with-barrels

# 4. Compact & thresholds
node .agent/skills/aquila-read/scripts/read-context.mjs --frontmatter-only
node .agent/skills/aquila-read/scripts/read-context.mjs --max-kb 120

# 5. Interactive human chats ONLY: also surface the git-ignored aquila-user.local.md
node .agent/skills/aquila-read/scripts/read-context.mjs --layer architecture --interactive
```

- The YAML header always reports `mode`, `layer`, sizes, and non-blocking `warnings` (oversized levels, missing dependency barrels, unknown drill-down targets).
- Drill-down flags with a non-`architecture` layer, unknown layers, and unknown boxes exit `1` with a clear error.
- **Headless immunity:** never pass `--interactive` from cron jobs, `aquila-step.mjs`, or any background loop.

## `layer-guard.mjs` Usage

```bash
# Authoritative git-diff verification (tracked + untracked changes; exits 1 listing violating paths)
node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer architecture --can-message cteo,human
node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer box:order_checkout --implementation --since dev

# Optional native CLI hook adapter (exit 2 = blocked, reason on stderr)
AQUILA_LAYER=product node .agent/skills/aquila-read/scripts/layer-guard.mjs --check-hook-stdin < payload.json
```

- Hook env: `AQUILA_LAYER` (required to activate), `AQUILA_CAN_MESSAGE`, `AQUILA_AGENT`, `AQUILA_IMPLEMENTATION=1`, `AQUILA_ALLOW_PURPOSE_WRITES=1`, `AQUILA_EXTRA_WRITES`, `AQUILA_INTERACTIVE=1`, `AQUILA_REPO`.
- Write tools (`Write`, `Edit`, `MultiEdit`, `write_file`, `replace`, ...) are checked against `writes`; read tools (`Read`, `read_file`, `read_many_files`) and search tools (`Glob`, `Grep`, `glob`, `search_file_content`) against the layer blindfold. Shell tools are not inspectable pre-flight—`--verify-git` catches them afterwards.
- `aquila-user.local.md` is never writable by any layer and is unreadable unless `AQUILA_INTERACTIVE=1`.
- Host glue paths come from the backticked paths on the `Host Glue Layer` line of `aquila-rules.md`.

## Workflow Pattern
1. Load your layer with `read-context.mjs --layer <layer>` at the start of a session or tick.
2. `mode: level-1` (architecture) -> inspect `# SUBLEVEL MANIFEST` and drill down only into relevant boxes.
3. Before committing (or in CI), run `layer-guard.mjs --verify-git --layer <layer>` to prove the change stayed in-layer.
