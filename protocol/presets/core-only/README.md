# Preset: `core-only` (`0.7.20261228`)

Install **Aquila Core only**—architecture contracts, canonical context layers, linting, and the Command Center—with **zero** Way-of-Working assumptions.

## Manifest

| Install | Source (`aquila-first`) | Target (`<repo>`) |
| :--- | :--- | :--- |
| Rules (Stack Adapter + Core Invariants + Context Layers) | `protocol/aquila-rules-repo-lite.md` | `aquila-rules.md` |
| Context reader & layer guard | `protocol/skills/aquila-read/` | `.agent/skills/aquila-read/` |
| Agent instructions | `protocol/AGENTS-snippet.md` → **Core-Only snippet** | `AGENTS.md` / `CLAUDE.md` |
| Boxes | — | `aquila-slices/`, `aquila-libraries/` |
| Optional product catalog | `protocol/templates/aquila-purposes-template.md` | `aquila-purposes.md` |
| Optional personas | `protocol/templates/aquila-persona-template.md` | `aquila-personas/<persona>.md` |
| Optional local human profile | `protocol/templates/aquila-user.local-template.md` | `aquila-user.local.md` (**git-ignored**) |
| Visualizer & linter | `packages/aquila-command-center/` (run from `aquila-first`) | generates `aquila-map.html` |

## Explicitly NOT Installed
- No `agentic-development/` folder, no queues, no `aquila-flow.md`.
- No `<repo-cteo>` worktree and no `-plan.md` locks.
- No background schedulers.

## Daily Use
- Any agent or human loads context with `node .agent/skills/aquila-read/scripts/read-context.mjs --layer <product|personas|architecture|box:<name>>`.
- Prove a change stayed in its layer (locally or in CI): `node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer <layer>`.
- Lint & visualize: `node <aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs . --lint` and `... . --out aquila-map.html` (the Flow tab is hidden automatically).

Upgrade to Flow any time by copying one of the other presets—no Core contract changes required.
