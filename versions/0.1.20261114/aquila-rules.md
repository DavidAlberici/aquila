## Aquila Version
0.1.20261114

## 0. Project Stack Adapter (Configure Per Target Repository)
> Fill out this block when placing `aquila-rules.md` in a new or existing repository so the Orchestrator and subagents adapt to the host stack while preserving Aquila's core laws.

- **Architecture Mode:** `monolith` *(e.g., Next.js App Router, Remix, Django, Rails, FastAPI + SPA)*
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer (Orchestrator-Managed):** `app/` *(routing, layouts, auth guards, cron triggers — NOT Aquila code)*
- **Database & Schema Isolation:** `PostgreSQL` (single shared DB instance; strict logical isolation via 5-letter table prefixes)
- **Migration & ORM Tooling:** `Flyway` (`flyway/db/migrations/`) + `Drizzle` (`npm run db:pull`)
- **Slice / Library Test Command:** `npx jest <target_folder>`
- **Legacy Directories (Existing Repos Only):** `slices/, pages/` *(legacy/frozen patterns; Aquila slices MUST NOT import internal legacy code directly)*

---

## 1. Core Philosophy
1. **Intentional Top-Down Design:** Aquila is a markdown-driven architecture that organizes software into nestable black-box vertical slices (`aquila-slices/`) and reusable horizontal libraries (`aquila-libraries/`). Both humans and AI agents navigate **top-down**:
   `Slice Overview (.md)` -> `Capability Spec (.md)` (or delegated `Child Slice (.md)`) -> `Executable Code`.
2. **Aquila vs. Host Glue:** Aquila produces self-contained vertical slices and libraries. Host framework routing/wiring (e.g., Next.js `app/`) is **glue code** outside Aquila, managed by the Main Orchestrator.
3. **Existing / Legacy Repo Compatibility (Strangler-Fig Ready):** Aquila can be adopted incrementally inside any existing codebase:
   - Legacy code may import public interfaces exported by `aquila-slices/<name>/` or `aquila-libraries/<name>/`.
   - Aquila slices MUST NOT directly import legacy business code or query legacy DB tables unless explicitly bridged via input parameters from glue code or an explicit rule in the slice's `Agent Policy`.

---

## 2. File Layout & Traceability Rules
1. **Flat Folder Structure (Unlimited Logical Nesting):**
   - All vertical slices live flat on disk under `aquila-slices/<slice_name>/` (regardless of nesting depth).
   - All libraries live flat on disk under `aquila-libraries/<library_name>/`.
   - Flat folders prevent deep path churn and make re-parenting trivial via `.md` metadata, while dependency diagrams can be generated directly from `.md` metadata at any time.
2. **Valid Aquila Markdown Contracts:**
   - Root governance: `aquila-rules.md`
   - Library spec: `aquila-libraries/<name>/aquila-library-<name>.md` (and `-plan.md` during planning)
   - Slice overview spec: `aquila-slices/<name>/aquila-slice-<name>.md` (and `-plan.md` during planning)
   - Capability spec (final intentional layer right above code): `aquila-slices/<name>/capabilities/<capability_slug>.md` (and `-plan.md` during planning)
3. **Git-Inferred `date-updated`:**
   - Do NOT hardcode `date-updated` in `.md` or source files; `date-updated` is inferred from git commit history.
   - All generated code inside a slice or library MUST be dated before or at the same time as its governing `.md` file promotion.
4. **Generated Code Headers:**
   - Every generated code file MUST start with a header comment declaring its governing Aquila `.md` file, `Parent` slice (or `null`), and the capability/functionality it implements:
     ```ts
     /**
      * @aquila-file aquila-slice-<slice_name>.md
      * @aquila-parent <aquila-slice-parent.md | null>
      * @aquila-capabilities <2.X Capability Title>
      */
     ```

---

## 3. Slices, Capabilities, Libraries & Family Boundaries
1. **Slices (Black-Box Ownership):**
   - Each `aquila-slice` owns its full vertical stack (frontend UI, backend logic, or both) and its own isolated database tables prefixed with a unique **5-letter abbreviation + underscore** (e.g., `teman_` for `tenant_manager`).
   - Slices share **nothing** internally: no shared DB tables, no cross-slice SQL joins/foreign keys, and no cross-slice internal file imports. Slices may import shared `aquila-libraries`.
   - A slice's public entrypoint (`index.ts` / module barrel) may export **ONLY**: FE components, FE functions, or BE functions (plus their public DTO types).
2. **Single-Parent Logical Nesting:**
   - Every slice has **at most one parent**: `Parent: null` (root slice) or `Parent: aquila-slice-<parent>.md`, to arbitrary depth.
   - Parent slices list their direct `Children` in Metadata so top-down readers see sub-boxes immediately.
3. **Strict Family Communication Scope (No Cousins):**
   - Two slices may interact—strictly through their public interfaces—**ONLY** if they are:
     1. **Parent <-> Direct Child**, or
     2. **Siblings** (sharing the exact same `Parent`, including root slices sharing `Parent: null`).
   - Direct communication with cousins, grandchildren, or unrelated branches is **forbidden**.
   - Every `aquila-slice-<name>.md` MUST explicitly state its **Allowed Slice Interactions** in plain text so its `slice-agent` immediately knows its exact communication scope.
4. **Capabilities (Final Intentional Layer Above Code):**
   - `## 2. Capabilities` in `aquila-slice-<name>.md` summarizes every intentional behavior of the box.
   - `capabilities/<capability_slug>.md` holds the concrete flow, payloads, validation rules, and `<prefix>_` table schemas right above executable code.
   - A capability either **resolves to local slice code** OR **delegates to / consumes an allowed family slice**. Any cross-slice dependency or child-slice delegation MUST be explicitly stated in **both** `aquila-slice-<name>.md` and `capabilities/<capability_slug>.md`.
5. **Libraries:**
   - `aquila-library-<name>.md` describes generic, cross-cutting utilities/classes/hooks with explicit usage docs.
   - Libraries MUST NOT depend on slices, and MUST NOT depend on other `aquila-library` packages unless explicitly authorized by a human.

---

## 4. Per-Slice AI Delegation (`Agent Policy`)
Each slice (and library) configures how much autonomy AI agents have inside that box via `## Agent Policy` in its main `.md` file. When omitted, the policy defaults to **`fully-automated`**.

### 4.1. Built-In Policy Presets
1. **`fully-automated` *(Default)*:**
   - Orchestrator + `slice-agent` autonomously draft/commit `-plan.md` on the integration branch (`dev`), create a feature branch, test temporal SQL, write code & tests, promote `.md` specs, run migrations, and wire glue code without pausing for human sign-off.
   - *Universal DB Safety Floor:* Destructive drops of populated tables/columns or edits to shared/legacy non-`<prefix>_` tables ALWAYS require human approval.
2. **`migration-gated`:**
   - Internal logic, UI, and non-breaking code updates are autonomous, **but** any DB schema/migration change or breaking public interface change MUST halt for explicit human approval.
3. **`plan-gated`:**
   - AI drafts and commits `-plan.md` files on `dev` and **stops**. No feature-branch code or SQL work may start until the human approves the plan.
4. **`locked`:**
   - Protected box. Off-limits to side-effect edits during work on other slices. Any modification requires explicit human authorization unlocking the task first.

### 4.2. Custom Per-Slice Instructions
- Below the preset, any slice may include freeform **Custom Instructions** tailored to its domain (e.g., *"Never delete rows in `tedoc_files`; LLM prompt edits require human approval; UI styling is fully automated"*).
- Every slice states its own `Agent Policy` explicitly (no hidden multi-level inheritance), and both the Orchestrator and that slice's `slice-agent` treat these rules as hard constraints.

---

## 5. Agentic Orchestration & Execution Protocol
1. **Single Human Entrypoint & Orchestrator Blindfold:**
   - The human interacts exclusively with the **Main Orchestrator** (high-reasoning model).
   - The Orchestrator manages host glue code and reads Aquila `.md` contracts and public `index.ts` barrels, **never** peeking into or editing internal slice/library generated code.
2. **Recursive `slice-agent` & `library-agent` Delegation:**
   - All slice/library inspection and implementation is delegated to isolated `slice-agent` / `library-agent` subagents (`Model: "flash"`) equipped with subagent tools so a parent `slice-agent` can query or delegate to allowed family `slice-agent`s.
   - Each `slice-agent` only accesses its own slice directory (`aquila-slices/<name>/`), its `.md` contracts, and public interfaces of allowed family slices.
3. **Parallel Reads, Sequential Writes:**
   - **Read-only queries** (capability checks, DTO questions) across allowed family `slice-agent`s may run **in parallel**.
   - **Code, SQL, and git mutations** MUST run **sequentially** (bottom-up: callee/child slice finishes and commits its public interface first; caller/parent slice consumes it next) to prevent git/DB collisions in a shared working tree.
4. **Plan-First Branching, Active `-plan.md` Mutex & Policy Gate Bubbling (`AWAITING_HUMAN_APPROVAL`):**
   - No code/SQL file may be touched until `-plan.md` is committed on `dev` (recording the `Active Branch`).
   - **Active `-plan.md` Slice Lock:** The existence of *any* `*-plan.md` file inside `aquila-slices/<name>/` (or `aquila-libraries/<name>/`) on `dev` is an **exclusive in-flight lock** on that slice/library. While a `-plan.md` exists on `dev`, **any new or concurrent changes targeting that same slice/library MUST be blocked** until the in-flight `-plan.md` finishes (promoted to `.md`, `-plan.md` removed, and feature branch merged back to `dev`), unless the human explicitly aborts the active plan. When two requests map to the same slice, the Orchestrator must block/queue the second until the first `-plan.md` lifecycle is completely closed on `dev`.
   - Whenever any `slice-agent` (at any nesting depth) encounters a gate required by its `Agent Policy`, it halts before crossing the gate and returns `AWAITING_HUMAN_APPROVAL` up the chain to the Orchestrator so the Orchestrator prompts the human.
5. **7-Step Atomic Feature-Branch Execution Loop:**
   1. Read `-plan.md` and `Agent Policy`.
   2. Create temporal forward + rollback `.sql`, apply forward SQL to dev DB (respecting `migration-gated` / DB safety rules), and commit.
   3. Implement slice code (with `@aquila-*` headers) and strict public interface barrel -> commit.
   4. Write & pass unit tests -> commit.
   5. Write & pass slice DB/interface integration tests (mocking external side-effects like emails/webhooks) -> commit.
   6. Promote `-plan.md` into live `.md` files (removing `-plan.md`) -> commit.
   7. Roll back temporal SQL in dev DB, remove temporal `.sql`, generate & run official DB migration + schema sync, re-verify all tests -> commit.
6. **Live Blocker Visibility on `dev`:**
   - If blocked or halted mid-work, roll back broken temporal SQL, commit safe WIP + a `temporal/` summary on the feature branch, checkout `dev`, record `## Current Status & Blockers` in the `-plan.md` file on `dev`, and commit so project status is always visible from `dev`.
