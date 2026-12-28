---
preset: "enterprise"                   # solo-tech | solo-business | enterprise | custom
worktree: "../<repo>-cteo"
branch: "dev"
# lint_command: "node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs . --lint"
agents:
  - id: requirements-sync
    skill: requirements-sync           # example upstream ingestion stub (Confluence / Jira -> proposals); see skills/requirements-sync/
    layer: product
    trigger: cron
    poll: true                         # runs a scheduled tick even when its own pending/ queue is empty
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

# Aquila Flow — `enterprise` Preset

An upstream **`requirements-sync`** agent (example stub: Confluence/Jira → outcome-only `proposal` envelopes) feeds **`cto`**, which plans slices and queues work orders for **`cteo`**. **`persona-qa`** verifies every merge black-box. Pair this preset with conservative slice/library governance: `policy.preset: plan-gated` for core domains, `migration-gated` for data-owning slices, and `locked` for compliance-critical boxes (which the Mailman will never hand to `cteo` without `human_signoff`).

```text
Confluence/Jira ─► requirements-sync ─► queues/cto ─► cto ─► queues/cteo ─► cteo ─► queues/persona-qa ─► persona-qa
                                            ▲                                                             │
                                            └──────────────────── bug-report ◄────────────────────────────┘
                     every agent ─► queues/human/pending (audience: product | tech | any)
```

## Queues
- `agentic-development/queues/{requirements-sync,cto,cteo,persona-qa}/{pending,in-progress,done}/`
- `agentic-development/queues/human/{pending,done}/`

## Flow Invariants (Non-Floating, Enforced by `aquila-step.mjs` + `layer-guard.mjs`)
1. **`concurrency: 1` per Agent Queue** (`queues/<agent>/in-progress/` lock).
2. **Single-Threaded `cteo` in `<repo-cteo>`**.
3. **Single Owner for `-plan.md` Locks** — only `cteo`.
4. **Single-Writer `aquila-purposes.md` & Slice Specs** — only `cto`; ingestion agents (e.g. `requirements-sync`) only drop `proposal` envelopes.
5. **Mandatory Circuit Breaker** — `turn > max_turns` / `policy-locked` → `queues/human/pending/`.

## Governance Guidance
- `plan-gated` boxes: `cteo` drafts `-plan.md` and escalates with `reason: policy-plan-gated`, `audience: tech` until a human approves under `## 4. Human Decisions / Approvals Log`.
- `migration-gated` boxes: schema changes escalate with `reason: policy-migration-gated` unless pre-approved in the work order.
- `locked` boxes: require `human_signoff: [<box>]` on the work order; otherwise the Mailman escalates with `reason: policy-locked` (zero tokens).
