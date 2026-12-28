# Preset: `solo-tech` (`0.7.20261228`)

Technical founder ⇄ **`cto`** (interactive, `--layer architecture`) → **`cteo`** (cron, `--layer box:<targets>` implementation mode inside `<repo-cteo>`) + shared **`human`** HITL inbox.

## Files
- [`aquila-flow.md`](./aquila-flow.md) → `<repo>/agentic-development/aquila-flow.md`

## Queues to Create
```text
agentic-development/queues/cto/{pending,in-progress,done}/
agentic-development/queues/cteo/{pending,in-progress,done}/
agentic-development/queues/human/{pending,done}/
```

## Skills
`aquila-read`, `aquila-flow`, `aquila-cto`, `aquila-cteo` → `<repo>/.agent/skills/`

## Schedules
- `cteo` every 10 minutes: `node .agent/skills/aquila-flow/scripts/aquila-step.mjs cteo --runner <opencode|claude|codex|gemini>`
- Optional async `cto` every 15 minutes (processes proposals/bug-reports dropped by humans or tools): `aquila-step.mjs cto --runner <cli>`
- In-IDE schedulers: `aquila-step.mjs --prepare cteo` → act on bundle → `aquila-step.mjs --finalize cteo`
