## Aquila Version
0.2.20261125 (Repo-Lite — Machine-Parseable YAML Frontmatter + Mandatory Markdown Skeletons; Distribute Rules Across `aquila-cto` & `aquila-cteo` Skills)

## 1. Project Stack Adapter
- **Stack & DB:** `TypeScript + Vite + React + Tailwind + React Flow (@xyflow/react) + Node.js CLI (packages/aquila-cli/); Stateless local file scanner (no database, db_prefix: null)`
- **Worktrees:** Main/CTO repo at `c:\Aquila\repositories\aquila-first` (`dev`); CTEO executor worktree at `c:\Aquila\repositories\aquila-first-cteo`.
- **Host Glue Layer:** `packages/aquila-cli/bin/` (CLI entrypoint & local `localhost:4400` server/watcher) and `packages/aquila-cli/src/` (Vite/React app shell & top-level screen routing — outside Aquila boxes).
- **Public Barrels:** `packages/aquila-cli/aquila-slices/<slice_name>/index.ts` and `packages/aquila-cli/aquila-libraries/<library_name>/index.ts`.
- **Intentions Catalog (Optional):** `packages/aquila-cli/aquila-intentions.md`.
- **Migrations & Tests:** No DB migrations (stateless); tests via `npm --prefix packages/aquila-cli test` (Vitest) and typecheck/build via `npm --prefix packages/aquila-cli run build`.
- **Legacy Folders:** `none` (greenfield software inside `packages/aquila-cli/`; pure protocol docs in `versions/` and dev metadata in `agentic-development/` are outside Aquila boxes and never imported by slices).

## 2. Core Invariants (Shared by CTO, CTEO, and Subagents)
1. **Flat Folders & Machine-Parseable Contracts (YAML Frontmatter + Fixed H2 Headings):**
   - Slices live flat in `packages/aquila-cli/aquila-slices/<name>/` (`aquila-slice-<name>.md` + `capabilities/<slug>.md`) with unlimited logical nesting via bare `snake_case` `parent` / `children` names. Libraries live flat in `packages/aquila-cli/aquila-libraries/<name>/` (`aquila-library-<name>.md`, zero business logic, zero slice dependencies).
   - **YAML frontmatter is the single source of truth** for metadata (never duplicated as prose bullets in the body; `summary` <= 300 chars):
     - **Slice:** `slice`, `summary`, `parent`, `children`, `calls` (`[{ slice, symbols }]`), `libraries`, `db_prefix` (`^[a-z]{5}_$` or `null`), `policy` (`{ preset, instructions? }`). Mandatory H2 headings: `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements`.
     - **Capability:** `capability`, `title`, `slice`, `summary`, `intentions` (`1..many` kebab-case slugs), `exports` (`[Symbol, ...]`), optional `calls`. Mandatory H2 headings: `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
     - **Library:** `library`, `summary`, `scope` (`frontend | backend | universal`), `libraries`, `exports`, `policy`. Mandatory H2 headings: `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.
   - `## Database` and `## Non-Functional Requirements` are flexible Markdown sections (SQL, Document/NoSQL, KV, Mermaid diagrams, or `None`) rendered verbatim in CTO Tech Specifications.
2. **Strict Black-Box & Family Boundaries:**
   - Each slice owns isolated `<5-char>_` persistence entities (or `null` if stateless) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices interact ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`), explicitly listed in `calls` (`slice` + imported `symbols`) in both the slice and calling capability frontmatter.
   - **Blindfold:** Orchestrators (`aquila-cto` and `aquila-cteo`) NEVER read or edit internal slice/library generated code—only `.md` contracts, `index.ts` barrels, and `packages/aquila-cli/{bin,src}/` glue.
3. **Per-Slice `policy` Frontmatter & Active `-plan.md` Lock:**
   - Every slice/library declares frontmatter `policy.preset` (`fully-automated` default, `migration-gated`, `plan-gated`, `locked`, plus optional `policy.instructions`).
   - Any existing `*-plan.md` on `dev` locks that box against concurrent plans/changes until promoted to `.md` and merged to `dev`.

## 3. Role Split
- **Interactive Planning (`aquila-cto` skill):** Collaborates with the human, inspects YAML frontmatter/`.md`/`index.ts` contracts + `packages/aquila-cli/aquila-intentions.md`, triages `human-in-the-loop/`, and enqueues work orders in `agentic-development/development-queue/queue/`.
- **Scheduled Execution (`aquila-cteo` skill):** Claims one runnable work order from `queue/` into `in-progress/`, locks via `-plan.md` on `dev` (preserving valid YAML frontmatter + mandatory H2 headings), executes `slice-agent`/`library-agent` builds + glue inside `c:\Aquila\repositories\aquila-first-cteo`, and routes to `completed/` or `human-in-the-loop/`.
