## Aquila Version
0.5.20261218 (Full Framework Reference — Deterministic `aquila-read` Context Loading + Product Purposes on CTO Radar + `cto-mailbox/` Async Extension Hook + Machine-Parseable YAML Frontmatter & Mandatory Markdown Skeletons; Distribute `aquila-rules-repo-lite.md` + `aquila-read` / `aquila-cto` / `aquila-cteo` Skills into Target Repos)

## 0. Project Stack Adapter (Configure Per Target Repository)
- **Architecture Mode:** `monolith` *(e.g., Next.js App Router, Remix, Django, Rails, FastAPI + SPA)*
- **Main / CTO Repository Path (`dev` branch):** `<path/to/repo>`
- **CTEO Isolated Git Worktree Path:** `<path/to/repo-cteo>` *(created via `git worktree add --detach <repo-cteo> dev`)*
- **Development Queue Root:** `agentic-development/development-queue/` (`queue/`, `in-progress/`, `completed/`, `human-in-the-loop/`)
- **CTO Mailbox Root:** `agentic-development/cto-mailbox/` (`inbox/`, `outbox/`, `archive/`)
- **Purposes Catalog (Optional):** `aquila-purposes.md` *(repo root; nestable outcome-only tree of product purposes; if omitted, flat purposes are derived from capability frontmatter)*
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer:** `app/` *(routing, layouts, auth guards, cron triggers — outside Aquila boxes)*
- **Database & Migration Tooling:** `PostgreSQL` (`<5-char>_` prefixes) + `Flyway` + `Drizzle` (`npm run db:pull`) *(or any SQL/Document/KV store documented in slice `## Database`)*
- **Test Command:** `npx jest <target_folder>`
- **Legacy Directories (Existing Repos Only):** `slices/, pages/` *(never imported internally by Aquila slices)*

---

## 1. Core Philosophy & Context-Driven Role Model
1. **Purpose-Driven Top-Down Hierarchy:** Software is organized into black-box vertical slices (`aquila-slices/<name>/`) and horizontal libraries (`aquila-libraries/<name>/`). Humans, the Aquila Command Center, and AI read **top-down**:
   `Product Purposes Tree (aquila-purposes.md)` -> `Slice Overview (.md)` -> `Capability Spec (.md)` (or delegated `Child Slice (.md)`) -> `Executable Code`.
2. **Context-Driven Agents (No Separate CPO Loop):** Agents are separated strictly when their *context boundaries* genuinely differ—never for personality roleplay:
   - **CTO Context (`aquila-cto` via `aquila-read`):** `Purposes + Slices + Libraries + HITL + CTO Mailbox` (blind to internal slice/library source code).
   - **CTEO Context (`aquila-cteo` + `slice-agent` / `library-agent`):** `Work Orders + Tech Specs + Code + Tests + Deploy` inside the isolated `<repo-cteo>` worktree.
   - **Optional External Extensions (e.g., Black-Box Personas, Arch Checks, Async Bridges):** Run outside core against the live app or contracts and communicate with the CTO exclusively through `agentic-development/cto-mailbox/`.
3. **Lean Target Repos, Three Portable Skills:**
   - Target repositories carry `aquila-rules-repo-lite.md` and three skills under `.agent/skills/`:
     1. **`aquila-read` (Deterministic Contract Reader):** Zero-dependency script (`scripts/read-context.mjs`) that loads `aquila-*purposes*.md` (Level 0), `aquila-library-*.md`, and `aquila-slice-*.md` (Level 1), auto-switching between `mode: full` (`<= 100 KB`) and `mode: level-1` + sublevel capability manifest (`--slices` / `--capabilities` drill-down, `--frontmatter-only`, `--max-kb`, and non-blocking oversized-level warnings).
     2. **`aquila-cto` (Chief Technical Officer — Interactive & Async Planner):** Collaborates with the human on `dev` (including "Purposes Altitude" outcome discussions and fresh-context second opinions), loads contracts via `aquila-read`, keeps `aquila-purposes.md` and Slice/Capability designs aligned, triages `human-in-the-loop/` and `cto-mailbox/inbox/`, and writes self-contained work orders (`YYYY-MM-DD-NN-<slug>.md`) into `queue/`.
     3. **`aquila-cteo` (Chief Technical Execution Officer — Scheduled Executor):** Runs on a recurring cron schedule (e.g., every 10 minutes), claims at most 1 runnable work order into `in-progress/`, locks target boxes via `-plan.md` on `dev`, runs `slice-agent` / `library-agent` builds + glue wiring inside `<repo-cteo>`, and moves finished items to `completed/` or paused/errored items to `human-in-the-loop/`.

---

## 2. File Layout, Slices, Capabilities & Family Boundaries
1. **Flat Disk Layout, Unlimited Logical Nesting:**
   - All slices live flat in `aquila-slices/<slice_name>/`; all libraries live flat in `aquila-libraries/<library_name>/`.
   - Use bare `snake_case` identifiers in slice/library frontmatter (`parent: null | <slice_name>`, `children: [<slice_name>, ...]`, `libraries: [<library_name>, ...]`)—never file paths like `aquila-slice-foo.md`.
   - **No Single Oversized Level:** Root slices, any parent slice's direct children, libraries, and any slice's `capabilities/` sublevel should stay within a comfortable context budget (soft limit: `<= 100 KB` and `<= 20` items; `aquila-read` emits non-blocking warnings when exceeded).
2. **Strict Black-Box & Family Scope (No Cousins):**
   - Each slice owns isolated `<5-char>_` persistence entities (regex `^[a-z]{5}_$`, or `db_prefix: null` if stateless; zero cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices may interact via `index.ts` ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`). Every outbound interaction is declared in `calls` (`slice` + imported `symbols`) in both `aquila-slice-<name>.md` and the calling `capabilities/<slug>.md`.
3. **Capabilities & Nestable Product Purposes (`Why <-> What`):**
   - `aquila-purposes.md` organizes *why* the product exists as a single-parent YAML tree (`children:` nested directly beneath each parent purpose), organized freely by user/business outcomes (e.g., flat list, `Journey -> Purpose`, or `Actor -> Journey -> Purpose`).
   - **Outcome-Only Guardrail:** `aquila-purposes.md` must stay strictly user/business-outcome focused—never include stack names, database tables, or implementation details in purpose summaries or notes. Purposes connect to technical architecture strictly via structured frontmatter links on Capabilities.
   - Top-level `default_own_capabilities` (boolean, default `false`) sets whether parent purposes (nodes with non-empty `children`) can hold direct capabilities of their own, overridable per parent via `own_capabilities: true | false`. Leaf purposes (`children` empty/omitted) always accept direct capabilities.
   - `capabilities/<capability_slug>.md` defines concrete payloads, rules, and public `exports` right above code. Each capability links to **`1..many`** kebab-case `purposes` slugs (attaching to the most specific applicable leaf—or `own_capabilities: true` parent—without redundantly listing its ancestors).
   - A parent purpose's capability count and enabling slices are computed deterministically as the unique union across itself (if `own_capabilities: true`) and all its descendants.
4. **Traceability:**
   - `date-updated` is inferred from git commit history (code committed before or with `.md` promotion).
   - Generated files start with `@aquila-file`, `@aquila-parent`, and `@aquila-capabilities` header comments.

---

## 3. Deterministic Machine-Parseable Contracts (YAML Frontmatter + Mandatory H2 Skeletons)
All Aquila specification files follow a **strict split**: minimal **YAML frontmatter** is the single source of truth for graph topology, indexing, and governance (never duplicated as prose bullets in the body), while **mandatory fixed `##` headings** hold flexible human/agent Markdown (SQL tables, NoSQL/Document/KV schemas, prose, Mermaid diagrams, or empty/`None`).

### 3.1. Frontmatter Schemas
- **Slice (`aquila-slices/<slice>/aquila-slice-<slice>.md`):**
  - `slice` (`snake_case`), `summary` (`<= 300` chars), `parent` (`null | <slice_name>`), `children` (`string[]`), `calls` (`Array<{ slice, symbols }>` — outbound `index.ts` symbols imported from parent/children/siblings), `libraries` (`string[]`), `db_prefix` (`null | <5-char>_`), `policy` (`{ preset, instructions? }`).
- **Capability (`aquila-slices/<slice>/capabilities/<slug>.md`):**
  - `capability` (`snake_case`), `title` (`string`), `slice` (`<slice_name>`), `summary` (`<= 300` chars), `purposes` (`string[]`, `1..many` kebab-case slugs), `exports` (`string[]`, symbol names exported via slice `index.ts`), `calls` (optional `Array<{ slice, symbols }>`, subset of slice `calls`).
- **Library (`aquila-libraries/<lib>/aquila-library-<lib>.md`):**
  - `library` (`snake_case`), `summary` (`<= 300` chars), `scope` (`frontend | backend | universal`), `libraries` (`string[]`), `exports` (`string[]`), `policy` (`{ preset, instructions? }`).
- **Purposes Catalog (Optional, `<repo>/aquila-purposes.md`):**
  - `default_own_capabilities` (optional `boolean`, default `false` — applies to parent nodes with non-empty `children`).
  - `purposes` (`Array<PurposeNode>` where `PurposeNode = { id, title, summary, own_capabilities?: boolean, children?: PurposeNode[] }`; `id` is globally unique across the tree, `summary` `<= 300` chars, strictly outcome-focused). When omitted, scanners derive flat root-level purposes from the union of capability `purposes` slugs.

### 3.2. Mandatory Markdown Skeletons (Extracted Verbatim by Visualizers)
- **Slice:** `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements` *(the last two power CTO Tech Specifications and accept any flexible format or `None`)*.
- **Capability:** `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
- **Library:** `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.

### 3.3. Deterministic Visualizer & Linter Guarantees
A lightweight scanner script can deterministically render all Aquila Command Center views (**CTO Topology**, **Purposes & Dedicated Purpose Pages**, **Execution Queue**, **Slice & Capability Overview/Internals**, **Governance & DB Atlas**) and lint invariants:
1. `parent` / `children` symmetry across all slices, and globally unique IDs across the `aquila-purposes.md` tree.
2. Every `slice.calls[].slice` is a direct `parent`, direct `child`, or `sibling` (no cousin edges).
3. Every `capability.calls` entry is a subset of its owning `slice.calls`, and every called symbol exists in the target slice's aggregated capability `exports`.
4. `db_prefix` matches `^[a-z]{5}_$` (or `null`), and every capability declares `1..many` `purposes` (matching `aquila-purposes.md` when present, and never attaching directly to a parent purpose whose effective `own_capabilities` is `false`).

---

## 4. Per-Slice AI Delegation (`policy` Frontmatter)
Declared in YAML frontmatter `policy.preset` inside each slice/library `.md` (defaults to **`fully-automated`** when omitted):
1. **`fully-automated` *(Default)*:** Autonomous end-to-end execution by CTEO + subagents (destructive drops or legacy/shared DB edits still require human approval).
2. **`migration-gated`:** Code/UI autonomous; DB schema migrations or breaking `index.ts` changes pause in `human-in-the-loop/` (`[APPROVAL_NEEDED]`) unless pre-approved in the work order's `Human Decisions / Approvals Log`.
3. **`plan-gated` *(review-required)*:** CTEO drafts `-plan.md` on `dev` and moves the work order to `human-in-the-loop/` (`[APPROVAL_NEEDED]`) until human review/approval is recorded.
4. **`locked` *(manual)*:** Protected box; async CTO loops must not emit autonomous CTEO implementation orders against it (escalating a Change Proposal to `human-in-the-loop/` instead), and CTEO requires an explicit human unlock decision in the work order before touching it.
5. **`policy.instructions`:** Optional list of plain-English guardrails enforced alongside the preset.

---

## 5. Asynchronous Handoff Queue & Concurrency Guarantees
1. **Four Queue Folders (`agentic-development/development-queue/`):**
   - `queue/` -> `in-progress/` -> (`completed/` | `human-in-the-loop/`).
2. **Three-Layer Concurrency & Dependency Protection:**
   - **Single Active CTEO Worker (`in-progress/` Mutex):** If `in-progress/` is non-empty, scheduled CTEO ticks exit immediately, preventing concurrent migration/ORM/DB races.
   - **Worktree Isolation (`<repo-cteo>`):** CTEO checks out feature branches and runs tests/migrations exclusively inside `<repo-cteo>`, never switching branches inside the human's main `<repo>` IDE workspace.
   - **Active `-plan.md` Slice Lock:** When an item pauses in `human-in-the-loop/`, its `*-plan.md` stays on `dev`, automatically blocking subsequent queued items touching that same slice while letting unrelated queued items proceed. Optional `Depends On` handles cross-slice ordering.

---

## 6. CTO Mailbox Extension Hook (`agentic-development/cto-mailbox/`)
Minimal, Git-tracked asynchronous dialogue interface (`<thread_id>-t<NN>.md`) enabling scheduled CTO loop ticks and optional external extensions (black-box Persona drivers, architectural checks, CI alerts, async human bridges, or fresh-context `cto:self` checks) without bloating Aquila Core:
1. **Folder Layout:**
   - `inbox/` (incoming messages for `aquila-cto`), `outbox/` (CTO replies written **only** when `expect_reply: true`), and `archive/` (processed `inbox/` messages kept for audit history).
2. **YAML Frontmatter Envelope (`protocol/templates/cto-mailbox-message-template.md`):**
   - **Incoming (`inbox/<thread_id>-t<NN>.md`):** `thread_id` (`string`), `sender` (`string`, e.g., `persona:<id>`, `check:arch`, `human:async`, `cto:self`), `turn` (`integer >= 1`), `max_turns` (`integer`, default `3`), `expect_reply` (`boolean`), optional `related_purposes` (`string[]`), `created_at` (`ISO-8601`), followed by `## Message`.
   - **Outgoing (`outbox/<thread_id>-t<NN>.md`, only if `expect_reply: true`):** `thread_id`, `in_reply_to`, `recipient`, `turn`, `max_turns`, `status` (`answered | needs-clarification | work-order-queued | escalated-hitl`), optional `work_order_ref` (`string`), `hitl_ref` (`string`, populated when `status == "escalated-hitl"`), `created_at`, followed by `## CTO Response`.
3. **Bounded-Turn Circuit Breaker & Policy Guardrails:**
   - **`turn >= max_turns` Circuit Breaker:** If an incoming message has `turn >= max_turns` and still cannot be resolved cleanly, `aquila-cto` stops bouncing, writes a concise thread summary into `development-queue/human-in-the-loop/`, and (when `expect_reply: true`) writes a final `outbox/` reply with `status: "escalated-hitl"` and `hitl_ref`.
   - **Policy Enforcement:** If resolving an async message requires changing a `locked` (`manual`) box—or requires human review under `plan-gated` (`review-required`)—`aquila-cto` never bypasses the gate: for `locked`/`manual` boxes it drafts a Change Proposal into `development-queue/human-in-the-loop/` (`status: "escalated-hitl"`), and moves every processed `inbox/` file to `cto-mailbox/archive/`.
