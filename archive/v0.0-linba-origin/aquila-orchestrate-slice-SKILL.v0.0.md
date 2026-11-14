---
name: aquila-orchestrate-slice
description: >-
  Orchestrates the end-to-end creation or expansion of an Aquila vertical slice
  following aquila-rules.md. Drafts the high-level slice plan and capability
  plan on the dev branch, iterates interactively with the user until the plan
  is approved, delegates implementation and atomic commits to a Gemini Flash
  slice-agent on a dedicated feature branch, and wires the Next.js glue layer.
---

# Aquila Slice Orchestrator (`aquila-orchestrate-slice`)

## Overview
Acts as the **Aquila Orchestrator** strictly enforcing [`aquila-rules.md`](file:///c:/Linba/Repositories/linba-first/aquila-rules.md). This skill separates the **human-readable semantic planning loop** on the `dev` branch from **autonomous implementation** by a dedicated `slice-agent` (running on Gemini Flash) on a feature branch, followed by Next.js `app/` glue code wiring.

## Dependencies
- [`aquila-rules.md`](file:///c:/Linba/Repositories/linba-first/aquila-rules.md): Authoritative architectural standard for Aquila slices and libraries.
- `drizzle-workflow`: Used by `slice-agent` during Step 7 to run `npm run db:pull` (`drizzle-kit pull`) after applying the final Flyway migration.

---

## Skill Parameters (Inputs from User Prompt)
When the user invokes this skill, extract or infer the following parameters:

| Parameter | Required? | Default / Description |
| :--- | :--- | :--- |
| **`slice_name`** | Yes | Snake-case slice name (e.g., `tenant_manager`). Maps to `aquila-slices/<slice_name>/`. |
| **`parent_slice`** | No | `null` for root-level slices, or parent slice name (`aquila-slice-<parent>.md`). |
| **`db_prefix`** | Yes | 5-letter table prefix ending in `_` (e.g., `teman_`). Can be read from existing slice `.md` if adding a capability to an existing slice. |
| **`domain_description`** | For new slices | 1-paragraph prose describing the overall slice domain and semantic intent. |
| **`capability_title`** | Yes | Numbered capability title (e.g., `2.1. Document uploading from team-panel`). |
| **`capability_slug`** | Inferred | Snake-case filename for the capability plan (e.g., `document_uploading_from_tenant_panel`). |
| **`happy_path_and_access`** | Yes | Plain prose covering the happy path and who can access/see the capability. |
| **`other_requirements`** | Optional | Bullet list of constraints worth surfacing at the slice documentation level. |
| **`libraries_used`** | Optional | `null` (default) or list of `aquila-library-*` dependencies. |
| **`branch_name`** | Optional | Default: `feat/aquila-<slice-kebab>-<capability-short>`. |
| **`db_preauthorized`** | Optional | Default `true` when only creating/modifying isolated `<db_prefix>*` tables; requires user approval if touching shared/legacy tables. |

---

## Workflow

### Phase 1: Plan Drafting & Interactive Iteration Loop on `dev` (MANDATORY)

1. **Ensure Clean `dev` Branch:**
   - Run `git checkout dev` and verify the working tree is clean.
   - **CRITICAL:** Never create or modify any code files (`.ts`, `.tsx`, `.sql`) on `dev`.

2. **Draft or Update the Two-Tier Plan Files on `dev`:**
   - **File 1 — High-Level Slice Plan (`aquila-slices/<slice_name>/aquila-slice-<slice_name>-plan.md`):**
     Keep this file concise, semantic, and human-readable. If `aquila-slice-<slice_name>.md` already exists (when adding a new capability to an existing slice), copy its current content into `aquila-slice-<slice_name>-plan.md` and append the new capability under `## 2. Capabilities`. Use this exact structure:
     ```markdown
     # Aquila Slice: `<slice_name>`

     ## Metadata
     - **Slice Name:** `<slice_name>`
     - **Parent:** `<parent_slice>`
     - **5-Letter DB Prefix:** `<db_prefix>`
     - **Libraries Used:** `<libraries_used>`

     ## 1. Domain & Semantic Intent
     <1-paragraph prose describing the slice's domain and semantic purpose.>

     ## 2. Capabilities

     ### 2.X. <Capability Title>
     <Plain description covering the happy path and access control rules.>

     #### Other Requirements
     - <Requirement / constraint 1>
     - <Requirement / constraint 2>

     #### Interface Summary
     1. `<ExportedComponentOrFunction>`: <1-sentence description of what it does and how Next.js glue code imports it. Note: Internal backend functions/actions used only by the slice's own FE component MUST NOT be listed here.>
     ```

   - **File 2 — Detailed Capability Plan (`aquila-slices/<slice_name>/capabilities/<capability_slug>-plan.md`):**
     Put the low-level flow, payload shape, `<db_prefix>` table schemas, and Next.js glue routing notes here so the high-level slice file stays clean:
     ```markdown
     # Capability Plan: <Capability Title>

     - **Parent Slice:** `aquila-slice-<slice_name>.md`
     - **Capability:** `2.X. <Capability Title>`
     - **5-Letter DB Prefix:** `<db_prefix>`

     ---

     ## 1. Capability Flow & Payload
     - <Detailed input/output payload and validation rules>
     - <Note on internal backend action/service vs. exposed interface>

     ---

     ## 2. Database Schema (`<db_prefix>`)
     All tables owned by `<slice_name>` are prefixed with `<db_prefix>` and have no cross-slice foreign keys or joins.

     ### Table: `<db_prefix><table_name>`
     <Table description>

     | Column | Type | Nullable | Description |
     | :--- | :--- | :--- | :--- |
     | ... | ... | ... | ... |

     ---

     ## 3. Next.js Glue Layer Integration (Orchestrator Scope in Phase 3)
     - **Exposed Slice Export (`aquila-slices/<slice_name>/index.ts`):**
       - `<ExportedComponentOrFunction>`
     - **Next.js Route Placement:**
       - <Target route under `app/` and authentication guard details>
     ```

3. **Commit the Plan Files on `dev`:**
   - Stage and commit both `-plan.md` files directly on `dev`:
     ```powershell
     git add aquila-slices/<slice_name>/; git commit -m "docs(aquila): add/update <slice_name> plan files on dev"
     ```

4. **STOP & Iterate with the User (The Plan Iteration Loop):**
   - Present clickable links to both `-plan.md` files and ask the user for feedback.
   - **Wait for user response.**
   - Whenever the user requests adjustments to the plan:
     1. Edit `aquila-slice-<slice_name>-plan.md` and/or `capabilities/<capability_slug>-plan.md` on `dev`.
     2. Commit the updated `-plan.md` files on `dev` (`docs(aquila): refine <slice_name> plan`).
     3. Present the updated files and ask for review again.
   - **Repeat this loop until the user explicitly approves** (e.g., *"Good, continue now"*).

5. **Create the Dedicated Implementation Branch:**
   - Once approved, branch off `dev`:
     ```powershell
     git checkout -b <branch_name>
     ```

---

### Phase 2: Delegate Implementation to `slice-agent` (Gemini Flash)

1. **Orchestrator Blindfold Rule:**
   - As the Orchestrator, you **MUST NOT** read or write Aquila-generated implementation code inside `aquila-slices/<slice_name>/`. You may only read `.md` files and `aquila-slices/<slice_name>/index.ts`.

2. **Define and Invoke `slice-agent` (`Model: "flash"`):**
   - Use `define_subagent` (with `enable_write_tools: true`) and `invoke_subagent` with **`Model: "flash"`** (Gemini Flash High).
   - Instruct `slice-agent` to execute the **7-Step Atomic Commit Sequence** on `<branch_name>` using PowerShell-native commands:
     - **Step 1:** Read `aquila-slice-<slice_name>-plan.md` and `capabilities/<capability_slug>-plan.md`.
     - **Step 2 (Commit #1):** Create `aquila-slices/<slice_name>/temporal-<db_prefix><table_name>.sql` with UP SQL and commented ROLLBACK SQL, apply UP SQL directly to the Railway dev PostgreSQL DB, and `git commit`.
     - **Step 3 (Commit #2):** Write all slice code inside `aquila-slices/<slice_name>/`. Every `.ts`/`.tsx` file MUST start with:
       ```ts
       // @parent: <parent_slice>
       // @aquila-file: aquila-slice-<slice_name>.md
       // @functionalities: <brief description>
       ```
       Ensure `aquila-slices/<slice_name>/index.ts` exports **ONLY** the items listed in `Interface Summary`. `git commit`.
     - **Step 4 (Commit #3):** Write unit tests in `aquila-slices/<slice_name>/__tests__/`, run `npx jest aquila-slices/<slice_name>`, fix code until 100% green, and `git commit`.
     - **Step 5 (Commit #4):** Write slice DB integration tests in `aquila-slices/<slice_name>/__tests__/` against the real Railway dev DB table(s), run `npx jest aquila-slices/<slice_name>`, fix code until 100% green, and `git commit`.
       - **CRITICAL (No External Side-Effects in Slice Tests):** Slice DB integration tests exist strictly to verify real PostgreSQL queries against `<db_prefix>*` tables in the Railway dev DB. Any external network side-effects (such as `EmailService` / Resend emails, webhooks, or third-party APIs) **MUST** be mocked or disabled in slice tests so real emails or external notifications are never triggered during test runs.
     - **Step 6 (Commit #5):** Promote the plan files by renaming `aquila-slice-<slice_name>-plan.md` -> `aquila-slice-<slice_name>.md` and `capabilities/<capability_slug>-plan.md` -> `capabilities/<capability_slug>.md` (removing `-plan.md` files), and `git commit`.
     - **Step 7 (Commit #6):** Roll back the temporal SQL in the dev DB and delete `temporal-*.sql`. Create the next sequential Flyway migration `flyway/db/migrations/V1.0.XX__<description>.sql`, run `flyway migrate`, run `npm run db:pull` (following `drizzle-workflow` to update `lib/db/schema.ts`), re-run `npx jest aquila-slices/<slice_name>` to verify 100% green, and `git commit`.

3. **Structured Subagent Report & Remediation Loop:**
   - Require `slice-agent` to return a structured report containing:
     1. Overall Status (`SUCCESS` or `BLOCKED`/`ERROR`)
     2. Table of chronological commit hashes and messages
     3. SQL & Flyway + Drizzle schema status
     4. Jest test suite output
     5. Exact exported signature in `aquila-slices/<slice_name>/index.ts`
   - If recoverable errors occur, message or re-invoke `slice-agent` (`Model: "flash"`) to remediate.

---

### Phase 3: Next.js Glue Code Wiring & Dev Deployment (Orchestrator)

1. **Read Only Public Contracts:**
   - Read ONLY `aquila-slices/<slice_name>/aquila-slice-<slice_name>.md`, `aquila-slices/<slice_name>/capabilities/<capability_slug>.md`, and `aquila-slices/<slice_name>/index.ts`.
2. **Wire into Next.js `app/`:**
   - Import the exported component/function from `@/aquila-slices/<slice_name>` into the target Next.js `app/` route (and update navigation/layout if appropriate).
3. **Commit on the Feature Branch:**
   - Stage and commit the glue changes on `<branch_name>`:
     ```powershell
     git add app/; git commit -m "feat(glue): wire <ExportedName> into Next.js app router"
     ```
4. **Merge to `dev` & Deploy to Dev Environment (Including Flyway Migrations):**
   - Switch to `dev` and merge `<branch_name>`:
     ```powershell
     git checkout dev; git merge <branch_name>
     ```
   - Ensure all Flyway migrations are applied to the Railway `development` PostgreSQL database (using the Railway dev DB credentials from `.env.development` / `linba-railway.ps1`):
     ```powershell
     Push-Location flyway; flyway -url="jdbc:postgresql://<host>:<port>/<db>" -user="<user>" -password="<password>" migrate; Pop-Location
     ```
   - Trigger deployment of `dev` to the Railway `development` environment (`.\linba-railway.ps1 up --service linba-first -e development --detach` or pushing `dev` to remote if auto-deploy is active) and verify the build succeeds.

---

### On Blocker Protocol (`dev` Branch Visibility)
If at any point in Phase 2 or Phase 3 an unresolvable blocker requiring human intervention is hit:
1. Ensure any broken temporal SQL in the dev DB is cleanly rolled back and commit all work-in-progress on `<branch_name>`.
2. Create `temporal/aquila-<slice_name>-block-summary.md` detailing work completed, commit hashes, and the exact blocker, then commit it on `<branch_name>`.
3. Switch back to `dev` (`git checkout dev`).
4. Update `aquila-slices/<slice_name>/aquila-slice-<slice_name>-plan.md` on `dev` by adding/updating a `## Current Status & Blockers` section linking to the `temporal/` summary, and commit on `dev`.

---

## Common Mistakes
1. **Writing code on `dev` or skipping the Plan Iteration Loop:** Never write `.ts`/`.tsx`/`.sql` files on `dev`, and never branch into Phase 2 before the user explicitly approves the `-plan.md` files on `dev`.
2. **Bloating `aquila-slice-<slice_name>-plan.md`:** Keep DB table schemas and payload details inside `capabilities/<capability_slug>-plan.md`. The main slice `.md` file must only contain Metadata, Section 1 (Domain prose), and Section 2 (Capabilities list with plain description, `Other Requirements`, and `Interface Summary`).
3. **Exposing internal backend actions in `Interface Summary`:** If a backend server action or service is only called by the slice's own frontend component, do NOT list it in `Interface Summary` or export it from `index.ts`.
4. **Triggering real emails or external APIs during Step 5 Slice DB Integration Tests:** Never allow Step 5 integration tests to trigger real transactional emails or external third-party calls; always mock external notification/email services in `__tests__/*.slice.test.ts` while keeping the PostgreSQL database assertions real.
