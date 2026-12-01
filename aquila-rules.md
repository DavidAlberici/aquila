## Aquila Version
0.4.2026113002 (Repo-Lite — Nestable Product Purposes + Machine-Parseable YAML Frontmatter + Mandatory Markdown Skeletons; Distribute Rules Across `aquila-cto` & `aquila-cteo` Skills)

## 1. Project Stack Adapter
- **Stack & DB:** `TypeScript + Vite + React + Node.js CLI (packages/aquila-command-center/); Stateless local file scanner (no database, db_prefix: null)`
- **Worktrees:** Main/CTO repo at `c:\Aquila\repositories\aquila-first` (`dev`); CTEO executor worktree at `c:\Aquila\repositories\aquila-first-cteo`.
- **Host Glue Layer:** `packages/aquila-command-center/bin/` (CLI entrypoint, Vite dev server, and `--lint` runner) and `packages/aquila-command-center/src/` (React SPA shell).
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts` (when using Aquila boxes).
- **Purposes Catalog (Optional):** `aquila-purposes.md`.
- **Migrations & Tests:** No DB migrations (stateless); typecheck & build via `npm --prefix packages/aquila-command-center run typecheck` and `npm --prefix packages/aquila-command-center run build`.
- **Legacy Folders:** `none` (pure protocol docs in `protocol/` and dev metadata in `agentic-development/` are outside Aquila boxes).

## 2. Core Invariants (Shared by CTO, CTEO, and Subagents)
1. **Flat Folders & Machine-Parseable Contracts (YAML Frontmatter + Fixed H2 Headings):**
   - Slices live flat in `aquila-slices/<name>/` (`aquila-slice-<name>.md` + `capabilities/<slug>.md`) with unlimited logical nesting via bare `snake_case` `parent` / `children` names. Libraries live flat in `aquila-libraries/<name>/` (`aquila-library-<name>.md`, zero business logic, zero slice dependencies).
   - **YAML frontmatter is the single source of truth** for metadata (never duplicated as prose bullets in the body; `summary` <= 300 chars):
     - **Slice:** `slice`, `summary`, `parent`, `children`, `calls` (`[{ slice, symbols }]`), `libraries`, `db_prefix` (`^[a-z]{5}_$` or `null`), `policy` (`{ preset, instructions? }`). Mandatory H2 headings: `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements`.
     - **Capability:** `capability`, `title`, `slice`, `summary`, `purposes` (`1..many` kebab-case slugs; attach only to leaves or `own_capabilities: true` parents), `exports` (`[Symbol, ...]`), optional `calls`. Mandatory H2 headings: `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
     - **Library:** `library`, `summary`, `scope` (`frontend | backend | universal`), `libraries`, `exports`, `policy`. Mandatory H2 headings: `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.
     - **Purposes (`aquila-purposes.md`, optional):** `default_own_capabilities` (default `false` for parents) + recursive `purposes: [{ id, title, summary, own_capabilities?, children? }]`. Parent capability counts roll up uniquely across self + descendants.
   - `## Database` and `## Non-Functional Requirements` are flexible Markdown sections (SQL, Document/NoSQL, KV, Mermaid diagrams, or `None`) rendered verbatim in CTO Tech Specifications.
2. **Strict Black-Box & Family Boundaries:**
   - Each slice owns isolated `<5-char>_` persistence entities (or `null` if stateless) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices interact ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`), explicitly listed in `calls` (`slice` + imported `symbols`) in both the slice and calling capability frontmatter.
   - **Blindfold:** Orchestrators (`aquila-cto` and `aquila-cteo`) NEVER read or edit internal slice/library generated code—only `.md` contracts, `index.ts` barrels, and host glue.
3. **Per-Slice `policy` Frontmatter & Active `-plan.md` Lock:**
   - Every slice/library declares frontmatter `policy.preset` (`fully-automated` default, `migration-gated`, `plan-gated`, `locked`, plus optional `policy.instructions`).
   - Any existing `*-plan.md` on `dev` locks that box against concurrent plans/changes until promoted to `.md` and merged to `dev`.

## 3. Role Split
- **Interactive Planning (`aquila-cto` skill):** Collaborates with the human, inspects YAML frontmatter/`.md`/`index.ts` contracts + `aquila-purposes.md` tree, triages `human-in-the-loop/`, and enqueues work orders in `agentic-development/development-queue/queue/`.
- **Scheduled Execution (`aquila-cteo` skill):** Claims one runnable work order from `queue/` into `in-progress/`, locks via `-plan.md` on `dev` (preserving valid YAML frontmatter + mandatory H2 headings), executes `slice-agent`/`library-agent` builds + glue inside `c:\Aquila\repositories\aquila-first-cteo`, and routes to `completed/` or `human-in-the-loop/`.
