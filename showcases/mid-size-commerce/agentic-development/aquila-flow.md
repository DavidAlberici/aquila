---
preset: "solo-business"
worktree: "../novacart-cteo"
branch: "dev"
lint_command: "node ../../packages/aquila-command-center/bin/aquila-command-center.mjs . --lint"
agents:
  - id: product
    skill: aquila-product
    layer: product
    trigger: interactive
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

# NovaCart — Aquila Flow (`solo-business` Preset)

NovaCart's business founder shapes outcomes with the `product` front door; the background `cto` turns confirmed proposals into work orders for `cteo` (inside `../novacart-cteo`), and `persona-qa` verifies every merge black-box using `aquila-personas/` before filing bug-reports back to `cto`. Everything blocked lands in `queues/human/pending/`.

## Flow Invariants
1. `concurrency: 1` per agent queue (`queues/<agent>/in-progress/`).
2. Only `cteo` executes code, tests, and migrations, exclusively inside `../novacart-cteo`.
3. Only `cteo` creates and promotes `*-plan.md` locks.
4. Only `cto` mutates `aquila-purposes.md` and slice specs; `product` and `persona-qa` send `proposal` / `bug-report` envelopes.
5. `turn > max_turns` or un-signed-off `locked` boxes route straight to `queues/human/pending/`.

## Showcase Threads
- `2026-11-26-checkout-address-autocomplete` — full loop that tripped the **circuit breaker** (bug-report at `turn 4 > max_turns 3`).
- `2026-11-28-faceted-search` — proposal → work order → persona verification → open bug-report (`max_turns: 5`).
- `2026-11-30-b2b-volume-pricing` — proposal → queued work order + a product-audience HITL decision.
- `2026-11-30-fedex-carrier-adapter` — `plan-gated` escalation holding the `shipping_fulfillment` `-plan.md` lock.
