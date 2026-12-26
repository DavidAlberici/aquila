## Aquila Version
0.6.20261226 (Full Framework Reference — Three-Altitude Product-to-Code Hierarchy [`Purposes -> Optional Use Cases -> Slices & Capabilities`] + Unified `own_capabilities` Rule + Optional `actor` & `acceptance` Criteria + Deterministic `aquila-read` Context + `cto-mailbox/` Async Extension Hook; Distribute `aquila-rules-repo-lite.md` + `aquila-read` / `aquila-cto` / `aquila-cteo` Skills into Target Repos)

## 0. Project Stack Adapter (Configure Per Target Repository)
- **Architecture Mode:** `monolith` *(e.g., Next.js App Router, Remix, Django, Rails, FastAPI + SPA)*
- **Main / CTO Repository Path (`dev` branch):** `<path/to/repo>`
- **CTEO Isolated Git Worktree Path:** `<path/to/repo-cteo>` *(created via `git worktree add --detach <repo-cteo> dev`)*
- **Development Queue Root:** `agentic-development/development-queue/` (`queue/`, `in-progress/`, `completed/`, `human-in-the-loop/`)
- **CTO Mailbox Root:** `agentic-development/cto-mailbox/` (`inbox/`, `outbox/`, `archive/`)
- **Purposes & Use Cases Catalog (Optional):** `aquila-purposes.md` *(repo root; unlimited-depth outcome-only tree of Product Purposes with optional cross-slice Use Cases; if omitted, flat purposes are derived from capability frontmatter)*
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer:** `app/` *(routing, layouts, auth guards, cron triggers — outside Aquila boxes)*
- **Database & Migration Tooling:** `PostgreSQL` (`<5-char>_` prefixes) + `Flyway` + `Drizzle` (`npm run db:pull`) *(or any SQL/Document/KV store documented in slice `## Database`)*
- **Test Command:** `npx jest <target_folder>`
- **Legacy Directories (Existing Repos Only):** `slices/, pages/` *(never imported internally by Aquila slices)*

---

## 1. Core Philosophy & Context-Driven Role Model
1. **Three-Altitude Top-Down Hierarchy (`Why -> What -> How`):** Software is organized into black-box vertical slices (`aquila-slices/<name>/`) and horizontal libraries (`aquila-libraries/<name>/`). App Owners, the Aquila Command Center, QA/Persona drivers, and AI read **top-down** across three progressive altitudes:
   - **Altitude 1 — Product Purposes (`aquila-purposes.md` tree):** *Why* the product exists (App Owner / Founder big ideas & outcomes; unlimited `children:` nesting).
   - **Altitude 2 — Use Cases (`use_cases:` on Purposes in `aquila-purposes.md`, optional):** *What* an actor can concretely do in the app across one or more slices (App Owner / PM / QA / Persona testing stories, with optional `actor` and `acceptance` bullets; zero tech jargon).
   - **Altitude 3 — Slices & Capabilities (`aquila-slices/<name>/`):** *How* the software is sliced, wired, and persisted (`aquila-slice-<name>.md` -> `capabilities/<slug>.md` -> `Executable Code`).
2. **Context-Driven Agents (No Separate CPO Loop):** Agents are separated strictly when their *context boundaries* genuinely differ—never for personality roleplay:
   - **CTO Context (`aquila-cto` via `aquila-read`):** `Purposes & Use Cases + Slices + Libraries + HITL + CTO Mailbox` (blind to internal slice/library source code).
   - **CTEO Context (`aquila-cteo` + `slice-agent` / `library-agent`):** `Work Orders + Tech Specs + Code + Tests + Deploy` inside the isolated `<repo-cteo>` worktree.
   - **Optional External Extensions (e.g., Black-Box Personas, Arch Checks, Async Bridges):** Run outside core against the live app or contracts (e.g., verifying Use Case `acceptance` criteria as `persona:<actor>`) and communicate with the CTO exclusively through `agentic-development/cto-mailbox/`.
3. **Lean Target Repos, Three Portable Skills:**
   - Target repositories carry `aquila-rules-repo-lite.md` and three skills under `.agent/skills/`:
     1. **`aquila-read` (Deterministic Contract Reader):** Zero-dependency script (`scripts/read-context.mjs`) that loads `aquila-*purposes*.md` (Level 0: Purposes & Use Cases), `aquila-library-*.md`, and `aquila-slice-*.md` (Level 1), auto-switching between `mode: full` (`<= 100 KB`) and `mode: level-1` + sublevel capability manifest (`--slices` / `--capabilities` drill-down, `--frontmatter-only`, `--max-kb`, and non-blocking oversized-level warnings).
     2. **`aquila-cto` (Chief Technical Officer — Interactive & Async Planner):** Collaborates with the human on `dev` (including "Purposes Altitude" outcome/use-case discussions and fresh-context second opinions), loads contracts via `aquila-read`, keeps `aquila-purposes.md` and Slice/Capability designs aligned, triages `human-in-the-loop/` and `cto-mailbox/inbox/`, and writes self-contained work orders (`YYYY-MM-DD-NN-<slug>.md`) into `queue/`.
     3. **`aquila-cteo` (Chief Technical Execution Officer — Scheduled Executor):** Runs on a recurring cron schedule (e.g., every 10 minutes), claims at most 1 runnable work order into `in-progress/`, locks target boxes via `-plan.md` on `dev`, runs `slice-agent` / `library-agent` builds + glue wiring inside `<repo-cteo>`, and moves finished items to `completed/` or paused/errored items to `human-in-the-loop/`.

---

## 2. File Layout, Slices, Capabilities, Use Cases & Family Boundaries
1. **Flat Disk Layout, Unlimited Logical Nesting:**
   - All slices live flat in `aquila-slices/<slice_name>/`; all libraries live flat in `aquila-libraries/<library_name>/`.
   - Use bare `snake_case` identifiers in slice/library frontmatter (`parent: null | <slice_name>`, `children: [<slice_name>, ...]`, `libraries: [<library_name>, ...]`)—never file paths like `aquila-slice-foo.md`.
   - **No Single Oversized Level:** Root slices, any parent slice's direct children, libraries, and any slice's `capabilities/` sublevel should stay within a comfortable context budget (soft limit: `<= 100 KB` and `<= 20` items; `aquila-read` emits non-blocking warnings when exceeded).
2. **Strict Black-Box & Family Scope (No Cousins):**
   - Each slice owns isolated `<5-char>_` persistence entities (regex `^[a-z]{5}_$`, or `db_prefix: null` if stateless; zero cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices may interact via `index.ts` ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`). Every outbound interaction is declared in `calls` (`slice` + imported `symbols`) in both `aquila-slice-<name>.md` and the calling `capabilities/<slug>.md`.
3. **Purposes, Optional Use Cases & Capabilities (`Why -> What -> How`):**
   - `aquila-purposes.md` organizes *why* the product exists as a single-parent YAML tree of unlimited depth (`children:` nested directly beneath each parent purpose), with optional concrete **`use_cases:`** nested under any purpose (`Purpose (1) -> (N) Use Case (M) <-> (N) Capability`).
   - **Outcome-Only Guardrail:** Everything in `aquila-purposes.md` (Purposes, Use Cases, `acceptance` criteria, and Vision notes) must stay strictly user/business-outcome focused—never include stack names, slice names, database tables, or implementation details. Product contracts connect to technical architecture strictly via structured frontmatter links on Capabilities.
   - **Unified `own_capabilities` Rule (Single Attachment Gate):** A Purpose accepts direct `purposes: [<purpose-id>]` links from Capabilities **iff** its effective `own_capabilities` is `true`:
     - If `own_capabilities: true | false` is explicitly set on the Purpose, that value always governs (including `own_capabilities: false` on a bare Purpose to require Use Cases before capabilities are attached, or `own_capabilities: true` to permit direct capabilities alongside `children` / `use_cases`).
     - Otherwise, a Purpose with non-empty `children` **or** non-empty `use_cases` defaults to top-level `default_own_capabilities` (boolean, default `false`), while a bare leaf Purpose (no `children` and no `use_cases`) defaults to `true` for zero-ceremony Day-1 projects.
   - `capabilities/<capability_slug>.md` defines concrete payloads, rules, and public `exports` right above code. Each capability declares at least one product link via **`use_cases`** (`0..many` kebab-case Use Case slugs, sharing reusable capabilities across multiple Use Cases) and/or **`purposes`** (`0..many` kebab-case Purpose slugs whose effective `own_capabilities` is `true`). When linking to `use_cases`, the owning Purpose and its ancestors are inferred automatically—never redundantly list them in `purposes`.
   - A Purpose's enabling capabilities, enabling slices, and total use cases are computed deterministically as the unique union across its own direct capabilities (when `own_capabilities: true`), all capabilities linked to its `use_cases`, and all its descendant `children`.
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
  - `capability` (`snake_case`), `title` (`string`), `slice` (`<slice_name>`), `summary` (`<= 300` chars), `use_cases` (optional `string[]`, kebab-case Use Case slugs from `aquila-purposes.md`), `purposes` (optional `string[]` when `use_cases` is non-empty, otherwise `1..many` kebab-case Purpose slugs; `(use_cases.length + purposes.length) >= 1`), `exports` (`string[]`, symbol names exported via slice `index.ts`), `calls` (optional `Array<{ slice, symbols }>`, subset of slice `calls`).
- **Library (`aquila-libraries/<lib>/aquila-library-<lib>.md`):**
  - `library` (`snake_case`), `summary` (`<= 300` chars), `scope` (`frontend | backend | universal`), `libraries` (`string[]`), `exports` (`string[]`), `policy` (`{ preset, instructions? }`).
- **Purposes & Use Cases Catalog (Optional, `<repo>/aquila-purposes.md`):**
  - `default_own_capabilities` (optional `boolean`, default `false` — applies to any Purpose node with non-empty `children` or non-empty `use_cases`).
  - `actors` (optional `string[]` — canonical actor slugs for multi-role apps; when declared, every `use_case.actor` is validated against this list).
  - `purposes` (`Array<PurposeNode>` where `PurposeNode = { id, title, summary, own_capabilities?: boolean, use_cases?: UseCaseNode[], children?: PurposeNode[] }` and `UseCaseNode = { id, title, summary, actor?: string, acceptance?: string[] }`; `id` is globally unique across **both** Purposes and Use Cases, `summary` `<= 300` chars, strictly outcome-focused). When omitted, scanners derive flat root-level purposes from capability `purposes` slugs.

### 3.2. Mandatory Markdown Skeletons (Extracted Verbatim by Visualizers)
- **Slice:** `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements` *(the last two power CTO Tech Specifications and accept any flexible format or `None`)*.
- **Capability:** `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
- **Library:** `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.

### 3.3. Deterministic Visualizer & Linter Guarantees
A lightweight scanner script can deterministically render all Aquila Command Center views (**CTO Topology**, **Purposes & Use Cases + Dedicated Purpose Pages**, **Execution Queue**, **Slice & Capability Overview/Internals**, **Governance & DB Atlas**) and lint invariants:
1. `parent` / `children` symmetry across all slices, globally unique IDs across all Purposes **and** Use Cases in `aquila-purposes.md`, and valid `use_case.actor` values when top-level `actors` is declared.
2. Every `slice.calls[].slice` is a direct `parent`, direct `child`, or `sibling` (no cousin edges).
3. Every `capability.calls` entry is a subset of its owning `slice.calls`, and every called symbol exists in the target slice's aggregated capability `exports`.
4. `db_prefix` matches `^[a-z]{5}_$` (or `null`), every capability declares `>= 1` valid product link across `use_cases` and/or `purposes` (never mixing up a Purpose ID in `use_cases` or a Use Case ID in `purposes`), and **no capability attaches directly via `purposes` to any Purpose whose effective `own_capabilities` is `false`** (including any Purpose that defines `use_cases` or `children` without `own_capabilities: true`).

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
Minimal, Git-tracked asynchronous dialogue interface (`<thread_id>-t<NN>.md`) enabling scheduled CTO loop ticks and optional external extensions (black-box Persona drivers verifying Use Case `acceptance` criteria, architectural checks, CI alerts, async human bridges, or fresh-context `cto:self` checks) without bloating Aquila Core:
1. **Folder Layout:**
   - `inbox/` (incoming messages for `aquila-cto`), `outbox/` (CTO replies written **only** when `expect_reply: true`), and `archive/` (processed `inbox/` messages kept for audit history).
2. **YAML Frontmatter Envelope (`protocol/templates/cto-mailbox-message-template.md`):**
   - **Incoming (`inbox/<thread_id>-t<NN>.md`):** `thread_id` (`string`), `sender` (`string`, e.g., `persona:<actor>`, `check:arch`, `human:async`, `cto:self`), `turn` (`integer >= 1`), `max_turns` (`integer`, default `3`), `expect_reply` (`boolean`), optional `related_purposes` (`string[]`), optional `related_use_cases` (`string[]`), `created_at` (`ISO-8601`), followed by `## Message`.
   - **Outgoing (`outbox/<thread_id>-t<NN>.md`, only if `expect_reply: true`):** `thread_id`, `in_reply_to`, `recipient`, `turn`, `max_turns`, `status` (`answered | needs-clarification | work-order-queued | escalated-hitl`), optional `work_order_ref` (`string`), `hitl_ref` (`string`, populated when `status == "escalated-hitl"`), `created_at`, followed by `## CTO Response`.
3. **Bounded-Turn Circuit Breaker & Policy Guardrails:**
   - **`turn >= max_turns` Circuit Breaker:** If an incoming message has `turn >= max_turns` and still cannot be resolved cleanly, `aquila-cto` stops bouncing, writes a concise thread summary into `development-queue/human-in-the-loop/`, and (when `expect_reply: true`) writes a final `outbox/` reply with `status: "escalated-hitl"` and `hitl_ref`.
   - **Policy Enforcement:** If resolving an async message requires changing a `locked` (`manual`) box—or requires human review under `plan-gated` (`review-required`)—`aquila-cto` never bypasses the gate: for `locked`/`manual` boxes it drafts a Change Proposal into `development-queue/human-in-the-loop/` (`status: "escalated-hitl"`), and moves every processed `inbox/` file to `cto-mailbox/archive/`.
