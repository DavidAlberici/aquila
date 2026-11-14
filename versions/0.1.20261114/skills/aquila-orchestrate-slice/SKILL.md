---
name: aquila-orchestrate-slice
description: >-
  Reusable Aquila Orchestrator skill for creating or modifying vertical slices in
  any Aquila-enabled repository (new or legacy). Respects per-slice Agent Policy
  (fully-automated default, migration-gated, plan-gated, locked, and custom
  instructions), maintains top-down Slice + Capability specs, and delegates code
  execution to recursive slice-agent subagents.
---

# Aquila Slice Orchestrator (`aquila-orchestrate-slice`)

## Overview
Acts as the **Main Orchestrator** enforcing the target repository's `aquila-rules.md` (including its `## 0. Project Stack Adapter`).

Key guarantees:
1. **Top-Down Intentional Specs:** Keeps `aquila-slice-<name>.md` concise (black-box overview, `Agent Policy`, family boundaries, capabilities map) and `capabilities/<slug>.md` concrete (final intentional layer right above code).
2. **Per-Slice `Agent Policy` Enforcement:** Defaults to **`fully-automated`** end-to-end execution unless the slice's `Agent Policy` specifies `migration-gated`, `plan-gated`, `locked`, or custom approval triggers.
3. **Orchestrator Blindfold & Recursive `slice-agent`s:** Never reads or edits internal slice implementation code; delegates to dedicated `slice-agent` subagents (which may query family `slice-agent`s in parallel for reads and run sequentially bottom-up for writes).

---

## Workflow

### Phase 0: Check Active `-plan.md` Lock, Repo Adapter & Slice Policy
1. Read root `aquila-rules.md` (`## 0. Project Stack Adapter` for glue directory, test command, and DB migration workflow).
2. **Enforce Active `-plan.md` Mutex on `dev`:**
   - Check `aquila-slices/<slice_name>/` (and `capabilities/`) on `dev` for any existing `*-plan.md` file.
   - If **any `*-plan.md` file already exists**, `<slice_name>` already has an in-flight change in progress: **BLOCK** any new/concurrent change to `<slice_name>` until the existing `-plan.md` is completed, promoted to `.md`, and merged into `dev` (unless the user explicitly aborts the in-flight plan).
3. If modifying an existing slice (or delegating to a family slice), read `aquila-slices/<slice_name>/aquila-slice-<slice_name>.md`:
   - Check **`## Agent Policy`** (`fully-automated` if omitted).
   - If `locked` and the user did not explicitly unlock this slice for modification, **STOP** and ask the user.
   - Verify **Allowed Slice Interactions** (`Parent`, `Children`, `Siblings`).

### Phase 1: Plan Drafting on `dev`
1. Ensure clean `dev` branch (`git checkout dev`). Never touch `.ts`/`.sql`/source files on `dev`.
2. Create or update:
   - `aquila-slices/<slice_name>/aquila-slice-<slice_name>-plan.md`
   - `aquila-slices/<slice_name>/capabilities/<capability_slug>-plan.md`
   *(Ensuring any child-slice delegation or sibling interface call is explicitly documented in **both** files.)*
3. Commit `-plan.md` files on `dev`.
4. **Check Policy Gate:**
   - If policy is **`plan-gated`** (or a custom rule requires plan sign-off): present links to the `-plan.md` files and **wait for human approval**.
   - If policy is **`fully-automated`** or **`migration-gated`** (without plan gate): proceed autonomously to Phase 2!

### Phase 2: Sequential Feature-Branch Execution via `slice-agent`
1. Create/checkout feature branch off `dev` (`git checkout -b feat/aquila-<slice-kebab>-<cap-short>`).
2. If multiple family slices require mutation, execute `slice-agent`s **sequentially bottom-up** (child/callee slice finishes and commits its `index.ts` first; parent/caller slice runs second). Read-only capability questions across family `slice-agent`s may run in parallel.
3. Define and invoke `slice-agent` (`Model: "flash"`, write tools + subagent tools enabled), injecting the slice's exact `## Agent Policy` + `Allowed Slice Interactions`:
   - **Step 1:** Read `-plan.md` specs and verify policy constraints. If **`migration-gated`** (or touching destructive/legacy DB schema) and SQL changes are needed, return `AWAITING_HUMAN_APPROVAL` immediately before applying SQL.
   - **Step 2 (Commit #1):** Write temporal UP + ROLLBACK `.sql`, apply UP SQL to dev DB, commit.
   - **Step 3 (Commit #2):** Write slice code with `@aquila-file` / `@aquila-parent` / `@aquila-capabilities` headers and strict `index.ts` exports, commit.
   - **Step 4 (Commit #3):** Write & pass unit tests, commit.
   - **Step 5 (Commit #4):** Write & pass slice DB/interface integration tests (mocking external side-effects such as emails/webhooks), commit.
   - **Step 6 (Commit #5):** Promote `-plan.md` files to live `.md` files (removing `-plan.md`), commit.
   - **Step 7 (Commit #6):** Roll back temporal SQL in dev DB, remove temporal `.sql`, create & run official migration + ORM pull per `Project Stack Adapter`, re-run slice tests, commit.
4. **Handle Subagent Result:**
   - If `AWAITING_HUMAN_APPROVAL`: ask the human clearly, then resume `slice-agent` once approved.
   - If `BLOCKED`: ensure temporal SQL is rolled back, record `## Current Status & Blockers` on `dev`'s `-plan.md`, and surface to the human.

### Phase 3: Host Glue Wiring (Orchestrator)
1. Read **only** the promoted `.md` specs and `aquila-slices/<slice_name>/index.ts`.
2. Wire exported components/functions into the host glue layer (e.g., `app/`) and commit on the feature branch.
3. Merge into `dev` (or open PR per repo convention) and run dev environment migrations if applicable.
