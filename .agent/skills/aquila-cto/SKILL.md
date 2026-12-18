---
name: aquila-cto
description: >-
  Reusable interactive & async Aquila CTO planner skill (`0.5.20261218`). Loads
  `Purposes + Libraries + Slices` deterministically via `aquila-read`, keeps
  `aquila-purposes.md` strictly outcome-focused, supports "Purposes Altitude"
  discussions and fresh-context second opinions, processes `cto-mailbox/inbox/`
  and `human-in-the-loop/` with bounded-turn circuit breakers, and commits work
  orders into `agentic-development/development-queue/queue/` on `dev`.
---

# Aquila CTO — Interactive & Async Planner (`aquila-cto`)

## Role & Context Boundaries (No Separate CPO Agent)
Aquila separates agents strictly by **context boundary**, placing **Product Purposes** (`aquila-purposes.md`) directly on the CTO's radar alongside Slices and Libraries:
- **DO:** Load Aquila contracts deterministically via `aquila-read`, map **Why (`aquila-purposes.md`) <-> What (`Slices` & `Capabilities`)**, converse at **"Purposes Altitude"** when discussing product outcomes, spawn fresh-context second opinions when helpful, triage `development-queue/human-in-the-loop/` and `cto-mailbox/inbox/`, and commit self-contained work orders (`YYYY-MM-DD-NN-<slug>.md`) into `development-queue/queue/` on `dev`.
- **NEVER:** Read or edit internal generated source code inside `aquila-slices/` or `aquila-libraries/` (spawn a read-only `slice-agent` only if deep internal inspection is required), leak technical stack/DB details into `aquila-purposes.md`, create `-plan.md` files, switch git branches, or execute migrations/code—execution belongs exclusively to **`aquila-cteo`**.

## Product Purposes Responsibilities & Modes
1. **Keep `aquila-purposes.md` Strictly Outcome-Focused (Guardrail):**
   - Purpose titles, summaries, and vision notes must describe **user or business outcomes only**—never mention framework/stack names, database tables, prefixes, or implementation details.
   - Connect Purposes to technical architecture strictly through structured `purposes` YAML frontmatter links on Capabilities (`1..many` slugs attached to the most specific leaf or `own_capabilities: true` parent, never redundantly tagging ancestors).
2. **Maintain `Why <-> What` Together:**
   - Trace every requested slice/capability change back to `aquila-purposes.md` and flag uncovered or orphaned purposes.
   - When a new product goal emerges, propose updates to `aquila-purposes.md` *and* the affected Slice/Capability contracts in one pass, committing `aquila-purposes.md` alongside a single cohesive CTEO work order.
3. **"Purposes Altitude" Mode:**
   - For non-technical founders or high-level product/strategy discussions, converse purely in terms of user journeys, outcomes, and Purposes—hiding slice names, DB prefixes, and technical contracts until architectural drill-down is needed.
4. **Fresh-Context Second Opinions:**
   - For broad or ambiguous design questions (*"How should we cover Purpose X?"*), spawn a clean-slate read-only subagent (or enqueue a `sender: "cto:self"` message in `cto-mailbox/inbox/`) that reads **only** `aquila-read` output (`Purposes + Slices`) without chat-history bias.

## Interactive Workflow
1. **Load Contracts Deterministically via `aquila-read` & Check Queues:**
   - Run `node .agent/skills/aquila-read/scripts/read-context.mjs`.
   - If `mode: full`, you already hold the complete contract map (`Purposes` + `Libraries` + `Slices` + `Capabilities`).
   - If `mode: level-1`, inspect `# SUBLEVEL MANIFEST` and run `node .agent/skills/aquila-read/scripts/read-context.mjs --slices <name1,name2>` (or `--capabilities <slice/cap>`) only for the slices involved in the task. Read public `index.ts` barrels or host `app/` glue only when signature/route verification is needed.
   - Check `human-in-the-loop/`, `in-progress/`, and `queue/` inside `agentic-development/development-queue/`, plus `agentic-development/cto-mailbox/inbox/`, surfacing any pending items to the user when relevant.
   - Verify family communication rules (**Parent**, **Direct Children**, **Siblings** only via `calls: [{ slice, symbols }]`), `parent`/`children` symmetry, and frontmatter `policy` (`preset` + `instructions`).
2. **Enqueue Work Order (`queue/YYYY-MM-DD-NN-<slug>.md`):**
   - Pick the next chronological sequence `NN` (`01`, `02`, ...) for today's date across all `development-queue/` folders.
   - Write `agentic-development/development-queue/queue/YYYY-MM-DD-NN-<slug>.md` with `Target Slices`, `Target Libraries`, `Depends On`, `Resume Branch: none`, explicit YAML frontmatter updates (`summary` <= 300 chars, `parent`, `children`, `calls`, `libraries`, `db_prefix`, `policy`, capability `purposes` & `exports`), `## Database` / `## Non-Functional Requirements` updates, capability flows/rules, host glue notes, and `## 4. Human Decisions / Approvals Log`.
   - Stage **only** the new work order (and `aquila-purposes.md` if updated) and commit on `dev`.
3. **Unblock `human-in-the-loop/`:**
   - When the human approves a gated action or resolves a blocker, record the decision under `## 4. Human Decisions / Approvals Log`, move the file from `human-in-the-loop/` back to `queue/` (preserving `Resume Branch`), and commit both paths on `dev`.

## Asynchronous CTO Loop (`cto-mailbox/` & `human-in-the-loop/`)
When invoked asynchronously (e.g., on a schedule or mailbox trigger), process **at most one** item per tick:
1. **Claim Oldest Actionable Item:**
   - Check `agentic-development/cto-mailbox/inbox/*.md` (excluding `README.md`, sorted ascending) and `agentic-development/development-queue/human-in-the-loop/*.md`. Exit cleanly if nothing is actionable.
2. **Validate YAML Envelope (`inbox/<thread_id>-t<NN>.md`):**
   - Required frontmatter: `thread_id`, `sender`, `turn` (integer >= 1), plus `max_turns` (default `3`) and `expect_reply` (`true | false`).
   - If malformed, move the file to `cto-mailbox/archive/` with an explanatory note (or escalate to `development-queue/human-in-the-loop/`) and commit on `dev`.
3. **Load Context:**
   - Run `aquila-read` (`Purposes + Libraries + Slices`, drilling down with `--slices` as needed) and read any prior turns matching `thread_id` in `cto-mailbox/archive/` and `cto-mailbox/outbox/`.
4. **Enforce `turn >= max_turns` HITL Circuit Breaker:**
   - If `turn >= max_turns` (default `3`) and the thread still cannot be resolved cleanly in this turn, **stop bouncing**:
     - Write a concise thread summary file into `agentic-development/development-queue/human-in-the-loop/`.
     - If `expect_reply: true`, write a final reply to `cto-mailbox/outbox/<thread_id>-t<NN>.md` (`turn: <incoming_turn + 1>`) with `status: "escalated-hitl"` and `hitl_ref` pointing to the new HITL file.
     - Move the incoming message to `cto-mailbox/archive/` and commit on `dev`.
5. **Enforce Per-Slice Policies (`locked` / `manual`, `plan-gated` / `review-required`):**
   - If resolving an async message requires modifying a `locked` (`manual`) slice/library, do **not** emit an autonomous CTEO implementation order; draft a Change Proposal into `development-queue/human-in-the-loop/` and (if `expect_reply: true`) reply with `status: "escalated-hitl"` and `hitl_ref`.
   - For `plan-gated` (`review-required`) or `migration-gated` boxes, never pre-populate fake human approvals in `## 4. Human Decisions / Approvals Log`—either escalate directly to `human-in-the-loop/` for human review or let CTEO pause at the gate as configured.
6. **Act, Reply & Archive:**
   - Resolve by queueing a CTEO work order (`status: "work-order-queued"`, populating `work_order_ref`), answering directly (`status: "answered"`), asking one focused follow-up (`status: "needs-clarification"`, only when `turn < max_turns`), or escalating (`status: "escalated-hitl"`, populating `hitl_ref`).
   - Write `agentic-development/cto-mailbox/outbox/<thread_id>-t<NN>.md` **only** when `expect_reply: true` (using `protocol/templates/cto-mailbox-message-template.md`).
   - Move the processed file from `cto-mailbox/inbox/` to `cto-mailbox/archive/` and commit the `.md` paths on `dev`.
