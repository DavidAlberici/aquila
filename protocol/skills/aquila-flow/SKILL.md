---
name: aquila-flow
description: >-
  Optional Aquila Flow plumbing skill (`0.7.20261228`). Explains and runs the
  deterministic zero-dependency Mailman `scripts/aquila-step.mjs`, configured by
  `agentic-development/aquila-flow.md`: single-worker `queues/<agent>/in-progress/`
  locks, oldest-eligible claims (cteo `depends_on` + `-plan.md` lock checks),
  zero-token `turn > max_turns` / `policy-locked` circuit breaker into the shared
  `queues/human/pending/` inbox, blindfolded prompt bundles via `aquila-read`,
  `--runner opencode|claude|codex|gemini|dry-run` OS-cron ticks, and
  `--prepare` / `--finalize` for in-IDE schedulers. Use to run a queue tick,
  inspect pipeline status, or validate queue envelopes.
---

# Aquila Flow — The Mailman (`aquila-flow`)

## Core vs Flow
- **Aquila Core** (`aquila-rules.md`, `aquila-read`, Command Center) works alone: zero queues, zero worktrees.
- **Aquila Flow** is optional and lives entirely under `agentic-development/`:
  - `agentic-development/aquila-flow.md` — active preset, agent roster (`id`, `skill`, `layer`, `trigger`, `can_message`, `uses_worktree`, optional `poll`), `worktree`, `branch`, optional `lint_command` and `runners` overrides.
  - `agentic-development/queues/<agent_id>/{pending,in-progress,done}/` — one queue per agent.
  - `agentic-development/queues/human/{pending,done}/` — the single shared HITL inbox for ALL agents.
- **The Mailman** (`aquila-step.mjs`) owns every move, lock, breaker, and commit. **The Brain** skills (`aquila-product`, `aquila-cto`, `aquila-cteo`, `aquila-persona`, custom agents) only think inside their Core layer and drop envelopes.

## Unified Queue Envelope
Every queue item is a Markdown file `queues/<to>/pending/<id>.md` whose YAML frontmatter follows `protocol/templates/queue-message-template.md` (work orders: `work-order-template.md`):
`id` (= filename), `from`, `to` (= queue folder), `type` (`proposal | bug-report | question | work-order | hitl-escalation`), `thread_id`, `turn`, `max_turns`, optional `related_purposes` / `related_use_cases`, `created_at`; plus `target_slices`, `target_libraries`, `depends_on`, `resume_branch` when `to: cteo`; plus `audience` (`product | tech | any`), `reason`, `return_to` when `to: human`.

## Commands

```bash
# Inspect the pipeline (per-agent counts + human inbox with audience/reason)
node .agent/skills/aquila-flow/scripts/aquila-step.mjs --status

# Validate aquila-flow.md + every queue envelope (exit 1 on problems)
node .agent/skills/aquila-flow/scripts/aquila-step.mjs --validate

# Read-only preview of the next tick (claims nothing, prints the prompt bundle)
node .agent/skills/aquila-flow/scripts/aquila-step.mjs cto --runner dry-run

# OS cron tick: claim -> run the CLI agent headless -> finalize
node .agent/skills/aquila-flow/scripts/aquila-step.mjs cteo --runner claude   # or opencode | codex | gemini

# In-IDE schedulers (e.g. /schedule): two-phase tick
node .agent/skills/aquila-flow/scripts/aquila-step.mjs --prepare cto          # claim + print bundle
# ...act on the bundle inside the IDE agent...
node .agent/skills/aquila-flow/scripts/aquila-step.mjs --finalize cto         # verify + move to done + commit
```

## Tick Algorithm (deterministic Node, zero LLM tokens for plumbing)
1. Parse and validate `agentic-development/aquila-flow.md`; locate `<agent-id>` (unknown agents / `human` exit `1`).
2. `queues/<agent>/in-progress/` non-empty → `BUSY: single-worker lock active`, exit `0`.
3. Scan `pending/` oldest-first: invalid envelopes (missing fields, wrong `to`, `from` not allowed to message `to`, bad targets) → `queues/human/pending/` (`reason: needs-clarification`, `audience: tech`); items whose `depends_on` are not in `done/` or whose targets hold an active `*-plan.md` lock (and `resume_branch: none`) are skipped. Nothing eligible → `IDLE` (or a scheduled `POLL` tick for `poll: true` agents).
4. **Circuit breaker:** `turn > max_turns` → rewrite `to: human`, `type: hitl-escalation`, `reason: max-turns-exceeded`, `return_to: <agent>`, `git mv` to `queues/human/pending/`, commit, exit `0`. Same for `policy.preset: locked` targets without `human_signoff` (`reason: policy-locked`).
5. Claim: `git mv pending/ → in-progress/`, commit on the configured `branch`.
6. Bundle: `read-context.mjs --layer <agent.layer>` (`implementation` resolves to `box:<target_slices,target_libraries>`; **never** `--interactive`) + `.agent/skills/<skill>/SKILL.md` + claimed message + prior messages sharing `thread_id`.
7. Runner: pipe the bundle into the CLI (`--runner`), with `AQUILA_LAYER`, `AQUILA_CAN_MESSAGE`, `AQUILA_AGENT`, `AQUILA_IMPLEMENTATION` exported for optional `layer-guard.mjs --check-hook-stdin` hooks. Runner failure → escalate to `human` (`audience: tech`).
8. Finalize: `layer-guard.mjs --verify-git` (layer writes + outbound `pending/` drops + own moves), validate every new envelope, run `lint_command` (if configured), then move `in-progress/ → done/` (or → `queues/human/pending/` when the agent rewrote the claimed item as a `hitl-escalation`) and commit. Any failure exits `1` without moving or committing.

## Flow Invariants (hardcoded)
1. `concurrency: 1` per agent queue.
2. Only the single `uses_worktree: true` agent (`cteo`) executes code inside `<repo-cteo>`.
3. Only `cteo` creates and promotes `*-plan.md` locks.
4. Only `cto` mutates `aquila-purposes.md` and slice specs on `dev` (upstream agents send `proposal` / `bug-report` envelopes).
5. Mandatory circuit breaker into `queues/human/pending/`.

## Human Triage (`queues/human/pending/`)
Humans (usually via an interactive `aquila-cto` or `aquila-product` chat) read the escalation, record a decision under `## Resolution` (and `## 4. Human Decisions / Approvals Log` for work orders), then either re-queue the item to `queues/<return_to>/pending/` (restoring `to` / `type`, resetting `turn: 1`, adding `human_signoff` when unlocking `locked` boxes) or archive it to `queues/human/done/`, and commit on `dev`.
