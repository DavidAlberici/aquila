---
preset: "enterprise"
worktree: "../aethergrid-cteo"
branch: "dev"
lint_command: "node ../../packages/aquila-command-center/bin/aquila-command-center.mjs . --lint"
agents:
  - id: confluence-sync
    skill: requirements-sync
    layer: product
    trigger: cron
    poll: true
    can_message: [cto]
  - id: cto
    skill: aquila-cto
    layer: architecture
    trigger: interactive-or-cron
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

# AetherGrid — Aquila Flow (`enterprise` Preset)

An upstream `confluence-sync` discovery agent (the preset's `requirements-sync` stub wired to AetherGrid's Confluence product space) turns approved requirement pages into outcome-only `proposal` envelopes for `cto`. `cto` plans slices and queues work orders for `cteo` (inside `../aethergrid-cteo`); `persona-qa` verifies merges black-box.

## Flow Invariants
1. `concurrency: 1` per agent queue.
2. Only `cteo` executes code inside `../aethergrid-cteo`.
3. Only `cteo` creates and promotes `*-plan.md` locks.
4. Only `cto` mutates `aquila-purposes.md` and slice specs; `confluence-sync` only drops proposals.
5. `turn > max_turns` or `locked` boxes without `human_signoff` route straight to `queues/human/pending/`.

## Governance
AetherGrid locks its compliance- and identity-critical boxes (`audit_trail`, `billing_engine`, `identity_federation`, `auth_crypto`, ...). Work orders touching them carry an explicit `human_signoff`; otherwise the Mailman escalates them with `reason: policy-locked` before any LLM tokens are spent (see `queues/human/pending/2026-12-01-06-siem-splunk-hec.md`).
