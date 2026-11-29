## Aquila Version
0.3.20261129 (Full Framework Reference — Machine-Parseable YAML Frontmatter + Mandatory Markdown Skeletons for CPO/CTO Visualizers; Distribute `aquila-rules-repo-lite.md` + `aquila-cto` / `aquila-cteo` Skills into Target Repos)

## 0. Project Stack Adapter (Configure Per Target Repository)
- **Architecture Mode:** `monolith` *(e.g., Next.js App Router, Remix, Django, Rails, FastAPI + SPA)*
- **Main / CTO Repository Path (`dev` branch):** `<path/to/repo>`
- **CTEO Isolated Git Worktree Path:** `<path/to/repo-cteo>` *(created via `git worktree add --detach <repo-cteo> dev`)*
- **Development Queue Root:** `agentic-development/development-queue/` (`queue/`, `in-progress/`, `completed/`, `human-in-the-loop/`)
- **Intentions Catalog (Optional):** `aquila-intentions.md` *(repo root; if omitted, intentions are derived from capability frontmatter)*
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer:** `app/` *(routing, layouts, auth guards, cron triggers — outside Aquila boxes)*
- **Database & Migration Tooling:** `PostgreSQL` (`<5-char>_` prefixes) + `Flyway` + `Drizzle` (`npm run db:pull`) *(or any SQL/Document/KV store documented in slice `## Database`)*
- **Test Command:** `npx jest <target_folder>`
- **Legacy Directories (Existing Repos Only):** `slices/, pages/` *(never imported internally by Aquila slices)*

---

## 1. Core Philosophy & Distributed Skill Architecture
1. **Intentional Top-Down Hierarchy:** Software is organized into black-box vertical slices (`aquila-slices/<name>/`) and horizontal libraries (`aquila-libraries/<name>/`). Humans, visualizers, and AI read **top-down**:
   `Product Intentions (aquila-intentions.md)` -> `Slice Overview (.md)` -> `Capability Spec (.md)` (or delegated `Child Slice (.md)`) -> `Executable Code`.
2. **Lean Target Repos, Role-Specific Skills:**
   - Target repositories carry `aquila-rules-repo-lite.md` (~40 lines) and split execution rules across two skills:
     1. **`aquila-cto` (Chief Technical Officer — Interactive Planner):** Collaborates with the human on `dev`, reads YAML frontmatter & `.md` contracts + `development-queue/`, triages `human-in-the-loop/`, maintains optional `aquila-intentions.md`, and writes self-contained work orders (`YYYY-MM-DD-NN-<slug>.md`) into `queue/`.
     2. **`aquila-cteo` (Chief Technical Execution Officer — Scheduled Executor):** Runs on a recurring cron schedule (e.g., every 10 minutes), claims at most 1 runnable work order into `in-progress/`, locks target boxes via `-plan.md` on `dev`, runs `slice-agent` / `library-agent` builds + glue wiring inside `<repo-cteo>`, and moves finished items to `completed/` or paused/errored items to `human-in-the-loop/`.

---

## 2. File Layout, Slices, Capabilities & Family Boundaries
1. **Flat Disk Layout, Unlimited Logical Nesting:**
   - All slices live flat in `aquila-slices/<slice_name>/`; all libraries live flat in `aquila-libraries/<library_name>/`.
   - Use bare `snake_case` identifiers in frontmatter (`parent: null | <slice_name>`, `children: [<slice_name>, ...]`, `libraries: [<library_name>, ...]`)—never file paths like `aquila-slice-foo.md`.
2. **Strict Black-Box & Family Scope (No Cousins):**
   - Each slice owns isolated `<5-char>_` persistence entities (regex `^[a-z]{5}_$`, or `db_prefix: null` if stateless; zero cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices may interact via `index.ts` ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`). Every outbound interaction is declared in `calls` (`slice` + imported `symbols`) in both `aquila-slice-<name>.md` and the calling `capabilities/<slug>.md`.
3. **Capabilities & Intentions (CPO <-> CTO Bridge):**
   - `capabilities/<capability_slug>.md` defines concrete payloads, rules, and public `exports` right above code.
   - Each capability links to **`1..many`** high-level product `intentions` (kebab-case slugs) that it enables. A single intention may be fulfilled by capabilities across multiple slices.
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
  - `capability` (`snake_case`), `title` (`string`), `slice` (`<slice_name>`), `summary` (`<= 300` chars), `intentions` (`string[]`, `1..many` kebab-case slugs), `exports` (`string[]`, symbol names exported via slice `index.ts`), `calls` (optional `Array<{ slice, symbols }>`, subset of slice `calls`).
- **Library (`aquila-libraries/<lib>/aquila-library-<lib>.md`):**
  - `library` (`snake_case`), `summary` (`<= 300` chars), `scope` (`frontend | backend | universal`), `libraries` (`string[]`), `exports` (`string[]`), `policy` (`{ preset, instructions? }`).
- **Intentions Catalog (Optional, `<repo>/aquila-intentions.md`):**
  - `intentions` (`Array<{ id, title, summary }>`). When omitted, scanners derive intentions from the union of capability `intentions` slugs.

### 3.2. Mandatory Markdown Skeletons (Extracted Verbatim by Visualizers)
- **Slice:** `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements` *(the last two power CTO Tech Specifications and accept any flexible format or `None`)*.
- **Capability:** `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
- **Library:** `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.

### 3.3. Deterministic Visualizer & Linter Guarantees
A lightweight scanner script can deterministically render all 4 screens (**CPO Intentions**, **CTO Slice Map**, **CTO Slice Internals**, **CTO Tech Specifications**) and lint invariants:
1. `parent` / `children` symmetry across all slices.
2. Every `slice.calls[].slice` is a direct `parent`, direct `child`, or `sibling` (no cousin edges).
3. Every `capability.calls` entry is a subset of its owning `slice.calls`, and every called symbol exists in the target slice's aggregated capability `exports`.
4. `db_prefix` matches `^[a-z]{5}_$` (or `null`), and every capability declares `1..many` `intentions` (matching `aquila-intentions.md` when present).

---

## 4. Per-Slice AI Delegation (`policy` Frontmatter)
Declared in YAML frontmatter `policy.preset` inside each slice/library `.md` (defaults to **`fully-automated`** when omitted):
1. **`fully-automated` *(Default)*:** Autonomous end-to-end execution by CTEO + subagents (destructive drops or legacy/shared DB edits still require human approval).
2. **`migration-gated`:** Code/UI autonomous; DB schema migrations or breaking `index.ts` changes pause in `human-in-the-loop/` (`[APPROVAL_NEEDED]`) unless pre-approved in the work order's `Human Decisions / Approvals Log`.
3. **`plan-gated`:** CTEO drafts `-plan.md` on `dev` and moves the work order to `human-in-the-loop/` (`[APPROVAL_NEEDED]`) until approved.
4. **`locked`:** Protected box; requires explicit human unlock decision in the work order before CTEO touches it.
5. **`policy.instructions`:** Optional list of plain-English guardrails enforced alongside the preset.

---

## 5. Asynchronous Handoff Queue & Concurrency Guarantees
1. **Four Queue Folders (`agentic-development/development-queue/`):**
   - `queue/` -> `in-progress/` -> (`completed/` | `human-in-the-loop/`).
2. **Three-Layer Concurrency & Dependency Protection:**
   - **Single Active CTEO Worker (`in-progress/` Mutex):** If `in-progress/` is non-empty, scheduled CTEO ticks exit immediately, preventing concurrent migration/ORM/DB races.
   - **Worktree Isolation (`<repo-cteo>`):** CTEO checks out feature branches and runs tests/migrations exclusively inside `<repo-cteo>`, never switching branches inside the human's main `<repo>` IDE workspace.
   - **Active `-plan.md` Slice Lock:** When an item pauses in `human-in-the-loop/`, its `*-plan.md` stays on `dev`, automatically blocking subsequent queued items touching that same slice while letting unrelated queued items proceed. Optional `Depends On` handles cross-slice ordering.
