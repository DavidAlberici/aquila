---
preset: "solo-business"                # solo-tech | solo-business | enterprise | custom
worktree: "../<repo>-cteo"             # isolated implementation worktree path for cteo
branch: "dev"
# lint_command: "node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs . --lint"
agents:
  - id: product
    skill: aquila-product
    layer: product
    trigger: interactive               # business co-founder's front door
    can_message: [cto]
  - id: cto
    skill: aquila-cto
    layer: architecture
    trigger: cron
    can_message: [cteo, human]
  - id: cteo
    skill: aquila-cteo
    layer: implementation
    uses_worktree: true
    trigger: cron
    can_message: [persona-qa, human]
  - id: persona-qa
    skill: aquila-persona
    layer: personas
    trigger: cron
    can_message: [cto, human]
---

# Aquila Flow — `solo-business` Preset

A business founder shapes outcomes with the **`product`** front door (blindfolded to `--layer product`). Confirmed outcomes become `proposal` envelopes for the background **`cto`**, which plans slices and queues work orders for **`cteo`**. After every merge, **`persona-qa`** verifies Use Case `acceptance` bullets black-box against the live app and files `bug-report`s back to `cto`.

```text
human ─► product ─► queues/cto ─► cto ─► queues/cteo ─► cteo ─► queues/persona-qa ─► persona-qa
                       ▲                                                              │
                       └─────────────────── bug-report (turn + 1) ◄───────────────────┘
          every agent ─► queues/human/pending (single shared HITL inbox; audience: product | tech | any)
```

## Queues
- `agentic-development/queues/{product,cto,cteo,persona-qa}/{pending,in-progress,done}/`
- `agentic-development/queues/human/{pending,done}/`

## Flow Invariants (Non-Floating, Enforced by `aquila-step.mjs` + `layer-guard.mjs`)
1. **`concurrency: 1` per Agent Queue** (`queues/<agent>/in-progress/` lock).
2. **Single-Threaded `cteo` in `<repo-cteo>`** — the only agent executing code, migrations, and tests.
3. **Single Owner for `-plan.md` Locks** — only `cteo` creates and promotes them.
4. **Single-Writer `aquila-purposes.md` & Slice Specs** — only `cto`; `product` and `persona-qa` never edit them (they send `proposal` / `bug-report` envelopes).
5. **Mandatory Circuit Breaker** — `turn > max_turns` or un-signed-off `locked` boxes go straight to `queues/human/pending/`.

## Scheduling
- `product`: interactive only (default skill for a `business` profile in `aquila-user.local.md`).
- `cto`: `*/15 * * * *` → `aquila-step.mjs cto --runner <cli>`
- `cteo`: `*/10 * * * *` → `aquila-step.mjs cteo --runner <cli>`
- `persona-qa`: `*/30 * * * *` → `aquila-step.mjs persona-qa --runner <cli>`
