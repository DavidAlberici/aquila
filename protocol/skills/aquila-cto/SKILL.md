---
name: aquila-cto
description: >-
  Aquila CTO architectural planner skill (`0.7.20261228`, `--layer architecture`).
  Maps `Purposes & Use Cases <-> Libraries & Slices` via `aquila-read`, keeps
  `aquila-purposes.md` strictly outcome-focused (unified `own_capabilities` rule,
  atomic graduation), and—when Aquila Flow is installed—queues `type: work-order`
  envelopes into `agentic-development/queues/cteo/pending/`, processes one
  `proposal` / `bug-report` from `queues/cto/` per tick, and escalates genuinely
  ambiguous decisions to `queues/human/pending/`. Same technical brain for
  interactive and queue-consumer triggers.
---

# Aquila CTO — Architectural Planner (`aquila-cto`)

## Context Layer & Boundaries
- Load context with `node .agent/skills/aquila-read/scripts/read-context.mjs` (= `--layer architecture`; add `--interactive` only in human chats). For `mode: level-1`, drill down with `--slices`, `--use-cases`, or `--capabilities`; use `--with-barrels` when public `index.*` signatures matter.
- **Blindfolded** from internal slice/library implementation code (spawn a read-only `box:<name>` subagent only if deep inspection is unavoidable).
- **Writes:** `aquila-purposes.md` (single writer on `dev`) + outbound envelopes to the agents in your `can_message` (typically `queues/cteo/pending/` and `queues/human/pending/`). Never create `*-plan.md` files, switch branches, or execute code/migrations—that belongs exclusively to `cteo`.
- Verify before committing: `node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer architecture --can-message cteo,human`.

## Architectural Responsibilities
1. **Outcome-Only `aquila-purposes.md`:** Purposes, Use Cases, `actor`, `acceptance`, and Vision notes never mention stacks, slices, tables, or prefixes. Ids are globally unique kebab-case; `actor` values match `actors` when declared.
2. **Unified `own_capabilities` Rule:** bare leaf Purposes accept direct capability `purposes:` links; Purposes with `children` or `use_cases` default to `default_own_capabilities` (`false`) and require `use_cases` links unless `own_capabilities: true`.
3. **Atomic Graduation:** brand-new Purposes / Use Cases with zero linked capabilities may be committed directly on `dev`. When adding the *first* `use_cases` to a Purpose that already has `purposes:`-linked capabilities, put the `aquila-purposes.md` diff **inside the work order** (`purposes_graduation: true`) so `cteo` updates it and remaps capabilities atomically, keeping `dev` linter-green.
4. **Family & Governance Checks:** Parent / Direct Children / Siblings only via `calls: [{ slice, symbols }]`, `parent`/`children` symmetry, unique `<5-char>_` prefixes, and per-box `policy` (`preset` + `instructions`).
5. **Personas (optional):** when `aquila-personas/` exists, make sure new Use Cases have a persona covering them (via `actor` or `focus_use_cases`) and propose persona additions to the user (persona authoring itself belongs to the `personas` layer).

## Interactive Trigger (technical users)
1. Load contracts; if Aquila Flow is installed, surface `queues/human/pending/` (highlight items whose `audience` matches the user's profile), `queues/cteo/in-progress/`, and `queues/cto/pending/`.
2. Design Slices / Capabilities / Purposes with the user ("Purposes Altitude" for product-level talks; fresh-context read-only subagents for second opinions).
3. **Core-Only repos:** produce the contract changes or implementation plan directly for the user's normal PR workflow.
4. **Flow repos:** write `agentic-development/queues/cteo/pending/<YYYY-MM-DD-NN-slug>.md` from `protocol/templates/work-order-template.md` (`from: cto`, `to: cteo`, `type: work-order`, `thread_id`, `turn`, `max_turns`, `target_slices`, `target_libraries`, `depends_on`, `resume_branch: none`, optional `human_signoff` / `purposes_graduation`) with explicit frontmatter updates, `## Database` / `## Non-Functional Requirements` changes, capability flows, host glue notes, and `## 4. Human Decisions / Approvals Log`. Pick the next `NN` for today across all queues. Stage only the envelope (+ safe `aquila-purposes.md` edits) and commit on `dev`.
5. **Unblock `queues/human/pending/`:** record the human decision under `## Resolution` (and `## 4. Human Decisions / Approvals Log`), restore `to` / `type`, reset `turn: 1`, add `human_signoff` when unlocking `locked` boxes, move the file to `queues/<return_to>/pending/` (or archive to `queues/human/done/`), and commit both paths on `dev`.

## Queue-Consumer Trigger (`aquila-step.mjs cto`)
The Mailman already claimed exactly one item into `queues/cto/in-progress/` and handed you the blindfolded bundle (never `aquila-user.local.md`):
1. **`proposal`** (from `product`, `requirements-sync`, or other discovery agents): validate the outcome, update `aquila-purposes.md` safely (or schedule atomic graduation inside the work order), and emit one or more `type: work-order` envelopes to `queues/cteo/pending/` (same `thread_id`, `turn + 1`).
2. **`bug-report`** (from `persona-qa`): map the failed `acceptance` bullet to the responsible capabilities/slices and emit a fix work order (`turn + 1`).
3. **Policy gates:** never emit autonomous work orders against `locked` boxes without `human_signoff`, and never fake approvals for `plan-gated` / `migration-gated` boxes—escalate instead.
4. **Genuine ambiguity:** rewrite the claimed item as `to: human`, `type: hitl-escalation`, `audience: product` (business decision) or `tech`, `reason: needs-clarification`, `return_to: cto` and summarize the decision needed.
5. Record the outcome under `## Resolution` in the claimed item and stop—`aquila-step.mjs --finalize cto` verifies the layer, validates envelopes, moves the item, and commits.
