# Preset: `enterprise` (`0.7.20261228`)

Upstream **`requirements-sync`** (example ingestion stub, `--layer product`, `poll: true`) → **`cto`** → **`cteo`** → **`persona-qa`** + shared **`human`** HITL inbox, paired with conservative per-box governance.

## Files
- [`aquila-flow.md`](./aquila-flow.md) → `<repo>/agentic-development/aquila-flow.md`
- [`skills/requirements-sync/SKILL.md`](./skills/requirements-sync/SKILL.md) → `<repo>/.agent/skills/requirements-sync/SKILL.md` (replace the stub connector; rename the agent, e.g. `confluence-sync`, if you like)

## Queues to Create
```text
agentic-development/queues/{requirements-sync,cto,cteo,persona-qa}/{pending,in-progress,done}/
agentic-development/queues/human/{pending,done}/
```

## Governance Guidance
| Box Type | Suggested `policy.preset` | Mailman / CTEO Behaviour |
| :--- | :--- | :--- |
| Compliance-critical (billing ledgers, audit trails) | `locked` | Mailman escalates any work order without `human_signoff` (`reason: policy-locked`, zero tokens) |
| Core domains | `plan-gated` | `cteo` drafts `-plan.md`, escalates (`policy-plan-gated`, `audience: tech`) until approved |
| Data-owning slices | `migration-gated` | Schema changes escalate (`policy-migration-gated`) unless pre-approved in the work order |
| Leaf UI / adapters | `fully-automated` | End-to-end autonomous |

## Schedules
- `requirements-sync` hourly, `cto` every 15 minutes, `cteo` every 10 minutes, `persona-qa` every 30 minutes: `node .agent/skills/aquila-flow/scripts/aquila-step.mjs <agent> --runner <cli>`
