## Aquila Version
0.1.202611141142 (Proposal)

## 1. Core Philosophy & Assumptions
1. **Stack & Infrastructure:** The project is a Next.js TypeScript monolith. Infrastructure and PostgreSQL run exclusively on **Railway** (Supabase is legacy/deprecated and must never be used).
2. **Intentional Top-Down Design:** Aquila is a markdown-driven architecture designed to organize black-box components, diagram dependencies, and control AI autonomy per box. Both humans and AI agents navigate **top-down** (from high-level slice intent -> capability intent -> child slice or executable code).
3. **Aquila vs. Glue:** Aquila governs vertical slices (`aquila-slices/`) and libraries (`aquila-libraries/`). Next.js routing/page wiring (`app/`) is **glue code** outside Aquila boxes, managed by the Main Orchestrator.

---

## 2. File Layout & Hierarchy Rules (Flat Disk, Unlimited Logical Nesting)
1. **Flat Folder Structure:**
   - All Aquila vertical slices live directly under `aquila-slices/<slice_name>/` (flat on disk, even when logically nested).
   - All Aquila libraries live directly under `aquila-libraries/<library_name>/`.
   - The legacy `slices/` directory (e.g., `slices/patrimonio`, `slices/tenant`) is NOT part of Aquila.
2. **Valid Aquila Markdown Files:**
   - Root governance: `aquila-rules.md`
   - Library spec: `aquila-libraries/<name>/aquila-library-<name>.md` (and `-plan.md` during planning)
   - Slice overview spec: `aquila-slices/<name>/aquila-slice-<name>.md` (and `-plan.md` during planning)
   - Capability spec (final intentional layer right above code): `aquila-slices/<name>/capabilities/<capability_slug>.md` (and `-plan.md` during planning)
3. **Git-Inferred Timestamps:** Neither slices, libraries, nor code files hardcode `date-updated`. The `date-updated` metadata is inferred from the last git commit touching the file. All generated code under a slice or library must be committed before or at the same time as its governing Aquila `.md` file.
4. **Generated Code Headers:** Every code file generated inside a slice or library MUST include a top header comment stating:
   - Governing Aquila `.md` file (`aquila-slice-<name>.md` or `aquila-library-<name>.md`)
   - Parent slice `.md` file (or `null` for root slices / libraries)
   - Relevant capabilities/functionalities implemented in that file

---

## 3. Slices, Capabilities & Family Boundaries
1. **Slices (Black-Box Boundaries):**
   - An `aquila-slice` describes a self-contained vertical domain (frontend, backend, or both) with its own isolated DB tables prefixed by a unique **5-letter abbreviation + underscore** (e.g., `teman_users` for `tenant_manager`).
   - Slices share **nothing** internally: no shared DB tables, no cross-slice SQL joins/foreign keys, and no shared internal code files. Slices may use shared `aquila-libraries`.
   - A slice's public contract (`aquila-slices/<name>/index.ts`) may export **only**: FE components, FE functions, or BE functions.
2. **Unlimited Nesting via Single Parent:**
   - Any slice can have `Parent: null` (root slice) or `Parent: aquila-slice-<parent>.md` (at most **one** parent, to arbitrary depth).
   - A parent slice lists its direct children in Metadata (`Children: [...]`) so readers can traverse down effortlessly.
3. **Strict Family Communication Scope:**
   - Two slices may interact (strictly through their `index.ts` interfaces) **ONLY** if they are:
     1. **Parent <-> Direct Child**, or
     2. **Siblings** (sharing the exact same `Parent`, including root siblings that share `Parent: null`).
   - Talking to non-siblings, cousins, grandchildren, or aunts/uncles directly is **forbidden**.
   - Every `aquila-slice-<name>.md` MUST explicitly state its allowed communication scope in plain text (e.g., *"Allowed slice interactions: ONLY `aquila-slice-tenant_manager.md` (parent), direct children `[...]`, and siblings under `tenant_manager`"*), so its `slice-agent` never has to guess.
4. **Capabilities (Final Intentional Layer Above Code):**
   - `## 2. Capabilities` inside `aquila-slice-<name>.md` gives a concise, human-readable map of everything the slice box does.
   - Each capability has a detailed spec in `capabilities/<capability_slug>.md`, which is the **last intentional description** immediately above executable code (payloads, business rules, `<prefix>_` table schemas, interface exports).
   - A capability can either:
     - **Resolve to local code** inside this slice, **OR**
     - **Delegate to / consume an allowed family slice** (child, sibling, or parent). When a capability relies on or delegates to another slice, this MUST be explicitly stated in **both** `aquila-slice-<name>.md` and `capabilities/<capability_slug>.md` (including the target slice's policy preset if delegating to a child slice).
5. **Libraries:**
   - `aquila-library-<name>.md` produces reusable utilities, classes, or hooks with clearly documented usage.
   - Libraries MUST NOT depend on slices, and MUST NOT depend on other `aquila-library` files unless explicitly instructed by the human.

---

## 4. Per-Slice AI Delegation (`Agent Policy`)
Each slice (and library) is its own world with configurable AI modification rules declared in `## Agent Policy` inside its main `.md` file. If omitted, a slice defaults to **`fully-automated`**.

### 4.1. Built-in Policy Presets
1. **`fully-automated` (Default):**
   - AI (Orchestrator + `slice-agent`) has full autonomy to create/commit `-plan.md` on `dev`, branch off, apply/test temporal SQL, write code & tests, promote `.md` files, and create/run isolated `<prefix>_` Flyway migrations without stopping for human sign-off.
   - *Safety floor still applies:* Destructive drops of populated columns/tables or changes touching shared/legacy non-`<prefix>_` tables ALWAYS require human approval.
2. **`migration-gated`:**
   - Internal code, UI, and additive non-DB changes are autonomous, **but** any DB schema/migration change or breaking change to `index.ts` interfaces MUST pause and obtain explicit human approval before execution.
3. **`plan-gated`:**
   - AI drafts `-plan.md` files on `dev` and **stops**. No feature-branch code or SQL changes may begin until the human explicitly approves the plan.
4. **`locked`:**
   - Protected box. Neither the Orchestrator nor any family `slice-agent` may modify this slice as a side-effect of work elsewhere. Any modification requires explicit human instruction unlocking the specific change first.

### 4.2. Custom Slice Instructions
- Below the preset in `## Agent Policy`, any slice can define **Custom Instructions** in plain English (e.g., *"Never delete rows in `tedoc_files`; OpenAI prompt tweaks require human approval, UI styling is fully automated"*).
- Both the **Orchestrator** (before scheduling changes) and the dedicated **`slice-agent`** (injected as hard system rules) MUST strictly obey a slice's preset + custom instructions.
- Every slice declares its own policy explicitly (defaulting to `fully-automated` if omitted) rather than relying on implicit multi-level inheritance, so reading a single box tells you its exact rules immediately.

---

## 5. Templates & Examples

### 5.1. `aquila-slice-<name>.md` Template
```markdown
# Aquila Slice: `user_manager`

## Metadata
- **Slice Name:** `user_manager`
- **Parent:** `null`
- **Children:** `aquila-slice-user_document_vault.md`
- **Allowed Slice Interactions:** Root siblings (`Parent: null`) and direct children (`user_document_vault`) via `index.ts` only.
- **5-Letter DB Prefix:** `usman_`
- **Libraries Used:** `aquila-library-logging_utils.md`

## Agent Policy
- **Preset:** `migration-gated`
- **Custom Instructions:**
  - Require explicit human approval before any Flyway migration on `usman_` tables or any signature removal in `index.ts`.
  - Read-only lookup additions and UI improvements are fully automated.

## 1. Domain & Semantic Intent
<Concise prose describing the slice's business domain and responsibility.>

## 2. Capabilities

### 2.1. User registration & profile lookup
<Intentional description, happy path, and access rules. Detailed spec: `capabilities/user_registration_and_lookup.md`.>
- **Slice Relations:** None (local code).
- **Interface Summary:**
  1. `getUserById`: Backend function returning basic user profile DTO.

### 2.2. Verified identity document storage
<Intentional description. Delegated to child slice `aquila-slice-user_document_vault.md` [Policy: `locked`]. Detailed spec: `capabilities/verified_identity_document_storage.md`.>
- **Slice Relations:** Delegates storage and retrieval to child slice `aquila-slice-user_document_vault.md`.
- **Interface Summary:**
  1. `UserDocumentUploadPanel`: Frontend component re-exported/wrapped for `app/` glue.
```

### 5.2. Generated Code File Header Example
```typescript
/**
 * @aquila-file aquila-slice-user_manager.md
 * @aquila-parent null
 * @aquila-capabilities 2.1 User registration & profile lookup
 * Note: date-updated is inferred from git commit history.
 */
```

---

## 6. Agentic Orchestration & Execution Protocol
1. **Single Human Entrypoint (The Orchestrator):**
   - The human interacts exclusively with the **Main Orchestrator** (running on a high-reasoning model).
   - The Orchestrator manages Next.js `app/` glue code and reads Aquila `.md` specs and public `index.ts` files.
   - **Strict Black-Box Rule:** The Orchestrator MUST NOT read or edit internal Aquila-generated code inside `aquila-slices/` or `aquila-libraries/`. All internal inspection, feasibility checks, and modifications MUST be delegated to dedicated `slice-agent` or `library-agent` subagents.
2. **Recursive `slice-agent` Delegation:**
   - Every `slice-agent` / `library-agent` is spawned on **Gemini Flash** (`Model: "flash"`) with subagent tools enabled so a parent `slice-agent` can query or delegate work to allowed family `slice-agent`s (children, siblings, or parent).
   - Each `slice-agent`'s context is strictly scoped to **its own slice folder** (`aquila-slices/<name>/`), its `.md` files, and the public `index.ts` interfaces of its allowed family neighbors. A `slice-agent` MUST NOT peek into another slice's internal code; it must message/invoke that neighbor's `slice-agent`.
3. **Parallel Reads, Sequential Writes (Monolith Git Safety):**
   - **Information Gathering (Read-Only):** The Orchestrator or a `slice-agent` may query multiple allowed family `slice-agent`s **in parallel** to check capabilities, types, or feasibility.
   - **Code & DB Mutations:** Because all slices share a flat git working tree and dev database, mutating `slice-agent`s MUST run **sequentially** (bottom-up: callee/child slice completes and commits its `index.ts` interface first, then caller/parent slice implements against it).
4. **Plan-First Branching Discipline:**
   - Before any code or SQL file is created, modified, or deleted, the corresponding `-plan.md` file(s) (`aquila-slice-<name>-plan.md` and `capabilities/<slug>-plan.md`, or `aquila-library-<name>-plan.md`) MUST be created and committed on the `dev` branch.
   - Respecting the slice's `Agent Policy` (proceeding immediately if `fully-automated`, or pausing if `plan-gated` / `locked`), all implementation work happens on a dedicated feature branch off `dev` until the `-plan.md` is promoted into the live `.md` file.
5. **Policy Gate Bubbling (`AWAITING_HUMAN_APPROVAL`):**
   - Subagents cannot talk directly to the human. Whenever a `slice-agent` (whether top-level or nested 3 levels deep) reaches an action restricted by its `Agent Policy` (e.g., a migration in `migration-gated`, plan start in `plan-gated`, any edit in `locked`, or a custom rule trigger), it MUST halt before crossing that gate and return a structured `AWAITING_HUMAN_APPROVAL` summary up the chain to the Orchestrator, which then prompts the human.
6. **Standard `slice-agent` Execution Loop & Temporal SQL Rollback:**
   - On the dedicated feature branch, the `slice-agent` executes in order with **frequent atomic commits** after every logical milestone:
     1. Read `-plan.md` and `Agent Policy`.
     2. Write forward + rollback SQL in a temporal `.sql` file (`temporal/`) and test directly against the dev DB (pausing first if `migration-gated` or touching dangerous/non-`<prefix>_` schema).
     3. Implement code + generated file headers -> commit.
     4. Write and pass unit tests -> commit (loop back to code if failing).
     5. Write and pass slice interface tests -> commit (loop back to code if failing).
     6. Promote `-plan.md` changes into live `aquila-slice-<name>.md` and `capabilities/<slug>.md` (removing `-plan.md`) -> commit.
     7. Roll back the temporal SQL in the dev DB, create the official Flyway migration, run Flyway + `npm run db:pull` (`drizzle-kit pull`), and re-run all tests -> commit.
7. **Structured Result Summaries & Blocker Visibility on `dev`:**
   - Every `slice-agent` / `library-agent` returns a structured summary to its caller (status: `COMPLETED` | `AWAITING_HUMAN_APPROVAL` | `BLOCKED`, commits, tests run, SQL/migrations applied, and interface changes).
   - If an unresolvable blocker or policy gate occurs mid-branch: commit safe WIP on the feature branch (rolling back broken temporal SQL), log details in `temporal/`, switch back to `dev`, append a `## Current Blockers / Status` section to the `-plan.md` file on `dev`, and commit—ensuring `dev` always reflects live project status at a glance.
