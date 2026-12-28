---
preset: "solo-tech"                    # solo-tech | solo-business | enterprise | custom
worktree: "../<repo>-cteo"             # isolated implementation worktree path for cteo (git worktree add --detach ../<repo>-cteo dev)
branch: "dev"                          # Mailman commits (claims, escalations, finalize) only on this branch
# lint_command: "node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs . --lint"
agents:
  - id: cto
    skill: aquila-cto
    layer: architecture
    trigger: interactive-or-cron       # interactive | cron | interactive-or-cron | manual
    can_message: [cteo, human]
  - id: cteo
    skill: aquila-cteo
    layer: implementation              # resolves to box:<target_slices + target_libraries> + host glue writes
    uses_worktree: true
    trigger: cron
    can_message: [human]
---

# Aquila Flow — `solo-tech` Preset

A technical founder designs Purposes, Use Cases, and Slices interactively with **`cto`**, which queues work orders for the background **`cteo`** executor. Every blocked item lands in the single shared **`human`** HITL inbox.

```text
human (interactive) ──► cto ──► queues/cteo/pending ──► cteo (cron, <repo-cteo>) ──► dev
                          ▲                                   │
                          └──────── queues/human/pending ◄────┘
```

## Queues
- `agentic-development/queues/cto/{pending,in-progress,done}/`
- `agentic-development/queues/cteo/{pending,in-progress,done}/`
- `agentic-development/queues/human/{pending,done}/` — single shared HITL inbox for ALL agents

## Flow Invariants (Non-Floating, Enforced by `aquila-step.mjs` + `layer-guard.mjs`)
1. **`concurrency: 1` per Agent Queue:** each agent processes at most one item at a time (`queues/<agent>/in-progress/` lock).
2. **Single-Threaded `cteo` in `<repo-cteo>`:** only `cteo` executes code, migrations, and tests, exclusively inside the isolated worktree.
3. **Single Owner for `-plan.md` Locks:** only `cteo` creates `*-plan.md` locks (when claiming) and promotes `-plan.md -> .md` (when merging to `dev`).
4. **Single-Writer `aquila-purposes.md` & Slice Specs:** only `cto` mutates `aquila-purposes.md` on `dev` (or schedules atomic graduation inside a `cteo` work order); upstream agents send `proposal` / `bug-report` envelopes to `queues/cto/pending/`.
5. **Mandatory Circuit Breaker:** any item with `turn > max_turns` (or touching a `policy.preset: locked` box without `human_signoff`) is routed straight to `queues/human/pending/` (`reason: max-turns-exceeded` / `policy-locked`).

## Scheduling
- `cto`: interactive chats (default skill), optionally `*/15 * * * *` → `node .agent/skills/aquila-flow/scripts/aquila-step.mjs cto --runner <cli>`
- `cteo`: `*/10 * * * *` → `node .agent/skills/aquila-flow/scripts/aquila-step.mjs cteo --runner <cli>`
- In-IDE schedulers: `aquila-step.mjs --prepare <agent>` → act on the printed bundle → `aquila-step.mjs --finalize <agent>`.
