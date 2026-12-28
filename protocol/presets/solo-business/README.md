# Preset: `solo-business` (`0.7.20261228`)

Business founder ⇄ **`product`** (interactive front door, `--layer product`) → **`cto`** (cron, `--layer architecture`) → **`cteo`** (cron, implementation in `<repo-cteo>`) → **`persona-qa`** (cron, `--layer personas` black-box verifier) + shared **`human`** HITL inbox.

Works on the exact same shared Git repository as a technical co-founder: each founder keeps a git-ignored `aquila-user.local.md` (`profile: business` → `default_skill: aquila-product`; `profile: tech` → `default_skill: aquila-cto`). Background loops never read it.

## Files
- [`aquila-flow.md`](./aquila-flow.md) → `<repo>/agentic-development/aquila-flow.md`

## Queues to Create
```text
agentic-development/queues/{product,cto,cteo,persona-qa}/{pending,in-progress,done}/
agentic-development/queues/human/{pending,done}/
```

## Skills
`aquila-read`, `aquila-flow`, `aquila-product`, `aquila-cto`, `aquila-cteo`, `aquila-persona` → `<repo>/.agent/skills/`

## Core Extras Recommended
- `aquila-purposes.md` with `actors` and verifiable Use Case `acceptance` bullets.
- `aquila-personas/*.md` (from `protocol/templates/aquila-persona-template.md`) so `persona-qa` has realistic black-box profiles.

## Schedules
- `cto` every 15 minutes, `cteo` every 10 minutes, `persona-qa` every 30 minutes: `node .agent/skills/aquila-flow/scripts/aquila-step.mjs <agent> --runner <cli>`
