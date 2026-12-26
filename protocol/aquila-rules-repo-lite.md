## Aquila Version
0.6.20261226 (Repo-Lite — Three-Altitude `Purposes -> Optional Use Cases -> Capabilities` + Unified `own_capabilities` Rule + Deterministic `aquila-read` Context + `cto-mailbox/` Extension Hook + Machine-Parseable YAML Frontmatter & Mandatory Markdown Skeletons; Distribute Rules Across `aquila-read`, `aquila-cto` & `aquila-cteo` Skills)

## 1. Project Stack Adapter
- **Stack & DB:** `<e.g., Next.js App Router TypeScript monolith; PostgreSQL>`
- **Worktrees:** Main/CTO repo at `<path/to/repo>` (`dev`); CTEO executor worktree at `<path/to/repo-cteo>`.
- **Host Glue Layer:** `app/` (routing, layouts, auth guards, cron/API triggers — outside Aquila boxes).
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts`.
- **Purposes & Use Cases Catalog (Optional):** `aquila-purposes.md` (repo root; unlimited-depth outcome-focused tree of Purposes with optional Use Cases; if omitted, derived flat from capability frontmatter).
- **Queues & Mailbox:** `agentic-development/development-queue/{queue,in-progress,completed,human-in-the-loop}/` and `agentic-development/cto-mailbox/{inbox,outbox,archive}/`.
- **Migrations & Tests:** `<Flyway + ORM pull>`; tests via `npx jest <target_folder>`.
- **Legacy Folders:** `<none | legacy paths>` (never import internal legacy code inside Aquila slices).

## 2. Core Invariants (Shared by CTO, CTEO, and Subagents)
1. **Flat Folders & Machine-Parseable Contracts (YAML Frontmatter + Fixed H2 Headings):**
   - Slices live flat in `aquila-slices/<name>/` (`aquila-slice-<name>.md` + `capabilities/<slug>.md`) with unlimited logical nesting via bare `snake_case` `parent` / `children` names (keep each single level `<= 20` items / `<= 100 KB`). Libraries live flat in `aquila-libraries/<name>/` (`aquila-library-<name>.md`, zero business logic, zero slice dependencies).
   - **YAML frontmatter is the single source of truth** for metadata (never duplicated as prose bullets in the body; `summary` <= 300 chars):
     - **Slice:** `slice`, `summary`, `parent`, `children`, `calls` (`[{ slice, symbols }]`), `libraries`, `db_prefix` (`^[a-z]{5}_$` or `null`), `policy` (`{ preset, instructions? }`). Mandatory H2 headings: `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements`.
     - **Capability:** `capability`, `title`, `slice`, `summary`, `use_cases` (optional `string[]` kebab-case Use Case slugs) and/or `purposes` (optional `string[]` kebab-case Purpose slugs; `(use_cases.length + purposes.length) >= 1`; `purposes` may ONLY target Purposes whose effective `own_capabilities` is `true`, and owning/ancestor Purposes of `use_cases` are inferred automatically), `exports` (`[Symbol, ...]`), optional `calls`. Mandatory H2 headings: `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
     - **Library:** `library`, `summary`, `scope` (`frontend | backend | universal`), `libraries`, `exports`, `policy`. Mandatory H2 headings: `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.
     - **Purposes & Use Cases (`aquila-purposes.md`, optional):** `default_own_capabilities` (default `false` for any Purpose with `children` or `use_cases`), optional `actors: [<actor>, ...]`, and recursive `purposes: [{ id, title, summary, own_capabilities?, use_cases?: [{ id, title, summary, actor?, acceptance? }], children? }]` (`id` globally unique across all Purposes & Use Cases; bare leaf Purposes with no `children` and no `use_cases` default to `own_capabilities: true`, overridable anywhere via explicit `own_capabilities: true | false`). **Guardrail:** Keep `aquila-purposes.md` strictly user/business-outcome focused (zero stack names, slice names, DB tables, or implementation details); link to technical slices exclusively via capability `use_cases` / `purposes` frontmatter.
   - `## Database` and `## Non-Functional Requirements` are flexible Markdown sections (SQL, Document/NoSQL, KV, Mermaid diagrams, or `None`) rendered verbatim in CTO Tech Specifications.
2. **Strict Black-Box & Family Boundaries:**
   - Each slice owns isolated `<5-char>_` persistence entities (no cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices interact ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`), explicitly listed in `calls` (`slice` + imported `symbols`) in both the slice and calling capability frontmatter.
   - **Blindfold:** Orchestrators (`aquila-cto` and `aquila-cteo`) NEVER read or edit internal slice/library generated code—only `.md` contracts (via `aquila-read`), `index.ts` barrels, and `app/` glue.
3. **Per-Slice `policy` Frontmatter, `-plan.md` Locks & `cto-mailbox/` Envelope:**
   - Every slice/library declares frontmatter `policy.preset` (`fully-automated` default, `migration-gated`, `plan-gated` [`review-required`], `locked` [`manual`], plus optional `policy.instructions`). Any active `*-plan.md` on `dev` locks that box until promoted.
   - Async extension messages in `cto-mailbox/inbox/<thread_id>-t<NN>.md` declare `thread_id`, `sender`, `turn`, `max_turns` (default `3`), `expect_reply` (`true | false`), optional `related_purposes`, optional `related_use_cases`, and `created_at`. Replies in `cto-mailbox/outbox/<thread_id>-t<NN>.md` (written only when `expect_reply: true`) declare `thread_id`, `in_reply_to`, `recipient`, `turn`, `max_turns`, `status` (`answered | needs-clarification | work-order-queued | escalated-hitl`), `work_order_ref`, `hitl_ref`, and `created_at`. When `turn >= max_turns` without resolution (or a `locked`/`manual` box is targeted), escalate to `development-queue/human-in-the-loop/` and archive the processed inbox message.

## 3. Context-Driven Role Split (No Separate CPO Loop)
- **Deterministic Contract Reading (`aquila-read` skill):** Runs `scripts/read-context.mjs` to auto-switch between `mode: full` (`<= 100 KB`) and `mode: level-1` (`Purposes & Use Cases + Libraries + Slices` + sublevel manifest, drilling down via `--slices` / `--capabilities`).
- **Interactive & Async Planning (`aquila-cto` skill):** Owns `Purposes & Use Cases + Slices + Libraries` on `dev` (supporting "Purposes Altitude" outcome/use-case conversations and fresh-context second opinions), triages `human-in-the-loop/` and `cto-mailbox/inbox/`, and enqueues work orders in `agentic-development/development-queue/queue/`.
- **Scheduled Execution (`aquila-cteo` skill):** Claims one runnable work order from `queue/` into `in-progress/`, locks via `-plan.md` on `dev`, executes `slice-agent`/`library-agent` builds + glue inside `<repo-cteo>`, and routes to `completed/` or `human-in-the-loop/`.
