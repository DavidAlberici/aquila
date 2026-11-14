## Aquila Version
0.2.20261114 (Repo-Lite — Distribute Rules Across `aquila-cto` & `aquila-cteo` Skills)

## 1. Project Stack Adapter
- **Stack & DB:** `<e.g., Next.js App Router TypeScript monolith; PostgreSQL>`
- **Worktrees:** Main/CTO repo at `<path/to/repo>` (`dev`); CTEO executor worktree at `<path/to/repo-cteo>`.
- **Host Glue Layer:** `app/` (routing, layouts, auth guards, cron/API triggers — outside Aquila boxes).
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts`.
- **Migrations & Tests:** `<Flyway + ORM pull>`; tests via `npx jest <target_folder>`.
- **Legacy Folders:** `<none | legacy paths>` (never import internal legacy code inside Aquila slices).

## 2. Core Invariants (Shared by CTO, CTEO, and Subagents)
1. **Top-Down Intentional Specs & Flat Folders:**
   - Slices live flat in `aquila-slices/<name>/` (`aquila-slice-<name>.md` + `capabilities/<slug>.md`, the final intentional layer right above code) with unlimited logical nesting via `Parent` / `Children`.
   - Libraries live flat in `aquila-libraries/<name>/` (`aquila-library-<name>.md`, zero business logic, zero slice dependencies).
2. **Strict Black-Box & Family Boundaries:**
   - Each slice owns isolated `<5-char>_` DB tables (no cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices interact ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `Parent`), explicitly listed in `Allowed Slice Interactions` and documented in both slice & capability `.md` files.
   - **Blindfold:** Orchestrators (`aquila-cto` and `aquila-cteo`) NEVER read or edit internal slice/library generated code—only `.md` contracts, `index.ts` barrels, and `app/` glue.
3. **Per-Slice `Agent Policy` & Active `-plan.md` Lock:**
   - Every box declares `## Agent Policy` (`fully-automated` default when omitted, `migration-gated`, `plan-gated`, `locked`, plus optional `Custom Instructions`).
   - Any existing `*-plan.md` on `dev` locks that box against concurrent plans/changes until promoted to `.md` and merged to `dev`.

## 3. Role Split
- **Interactive Planning (`aquila-cto` skill):** Collaborates with the human, inspects `.md`/`index.ts` contracts, triages `human-in-the-loop/`, and enqueues work orders in `agentic-development/development-queue/queue/`.
- **Scheduled Execution (`aquila-cteo` skill):** Claims one runnable work order from `queue/` into `in-progress/`, locks via `-plan.md` on `dev`, executes `slice-agent`/`library-agent` builds + glue inside `<repo-cteo>`, and routes to `completed/` or `human-in-the-loop/`.
