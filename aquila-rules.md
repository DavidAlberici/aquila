## Aquila Version
0.5.20261218 (Repo-Lite — Deterministic `aquila-read` Context + Product Purposes on CTO Radar + `cto-mailbox/` Extension Hook + Machine-Parseable YAML Frontmatter & Mandatory Markdown Skeletons; Distribute Rules Across `aquila-read`, `aquila-cto` & `aquila-cteo` Skills)

## 1. Project Stack Adapter
- **Stack & DB:** `TypeScript + Vite + React + Node.js CLI (packages/aquila-command-center/); Stateless local file scanner (no database, db_prefix: null)`
- **Worktrees:** Main/CTO repo at `c:\Aquila\repositories\aquila-first` (`dev`); CTEO executor worktree at `c:\Aquila\repositories\aquila-first-cteo`.
- **Host Glue Layer:** `packages/aquila-command-center/bin/` (CLI entrypoint, Vite dev server, and `--lint` runner) and `packages/aquila-command-center/src/` (React SPA shell).
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts` (when using Aquila boxes).
- **Purposes Catalog (Optional):** `aquila-purposes.md`.
- **Queues & Mailbox:** `agentic-development/development-queue/{queue,in-progress,completed,human-in-the-loop}/` and `agentic-development/cto-mailbox/{inbox,outbox,archive}/`.
- **Migrations & Tests:** No DB migrations (stateless); typecheck & build via `npm --prefix packages/aquila-command-center run typecheck` and `npm --prefix packages/aquila-command-center run build`.
- **Legacy Folders:** `none` (pure protocol docs in `protocol/` and dev metadata in `agentic-development/` are outside Aquila boxes).

## 2. Core Invariants (Shared by CTO, CTEO, and Subagents)
1. **Flat Folders & Machine-Parseable Contracts (YAML Frontmatter + Fixed H2 Headings):**
   - Slices live flat in `aquila-slices/<name>/` (`aquila-slice-<name>.md` + `capabilities/<slug>.md`) with unlimited logical nesting via bare `snake_case` `parent` / `children` names (keep each single level `<= 20` items / `<= 100 KB`). Libraries live flat in `aquila-libraries/<name>/` (`aquila-library-<name>.md`, zero business logic, zero slice dependencies).
   - **YAML frontmatter is the single source of truth** for metadata (never duplicated as prose bullets in the body; `summary` <= 300 chars):
     - **Slice:** `slice`, `summary`, `parent`, `children`, `calls` (`[{ slice, symbols }]`), `libraries`, `db_prefix` (`^[a-z]{5}_$` or `null`), `policy` (`{ preset, instructions? }`). Mandatory H2 headings: `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements`.
     - **Capability:** `capability`, `title`, `slice`, `summary`, `purposes` (`1..many` kebab-case slugs; attach only to leaves or `own_capabilities: true` parents), `exports` (`[Symbol, ...]`), optional `calls`. Mandatory H2 headings: `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
     - **Library:** `library`, `summary`, `scope` (`frontend | backend | universal`), `libraries`, `exports`, `policy`. Mandatory H2 headings: `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.
     - **Purposes (`aquila-purposes.md`, optional):** `default_own_capabilities` (default `false` for parents) + recursive `purposes: [{ id, title, summary, own_capabilities?, children? }]`. **Guardrail:** Keep `aquila-purposes.md` strictly user/business-outcome focused (zero stack names, DB tables, or implementation details); link to technical slices exclusively via capability `purposes` frontmatter.
   - `## Database` and `## Non-Functional Requirements` are flexible Markdown sections (SQL, Document/NoSQL, KV, Mermaid diagrams, or `None`) rendered verbatim in CTO Tech Specifications.
2. **Strict Black-Box & Family Boundaries:**
   - Each slice owns isolated `<5-char>_` persistence entities (or `null` if stateless) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices interact ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`), explicitly listed in `calls` (`slice` + imported `symbols`) in both the slice and calling capability frontmatter.
   - **Blindfold:** Orchestrators (`aquila-cto` and `aquila-cteo`) NEVER read or edit internal slice/library generated code—only `.md` contracts (via `aquila-read`), `index.ts` barrels, and host glue.
3. **Per-Slice `policy` Frontmatter, `-plan.md` Locks & `cto-mailbox/` Envelope:**
   - Every slice/library declares frontmatter `policy.preset` (`fully-automated` default, `migration-gated`, `plan-gated` [`review-required`], `locked` [`manual`], plus optional `policy.instructions`). Any active `*-plan.md` on `dev` locks that box until promoted.
   - Async extension messages in `cto-mailbox/inbox/<thread_id>-t<NN>.md` declare `thread_id`, `sender`, `turn`, `max_turns` (default `3`), `expect_reply` (`true | false`), optional `related_purposes`, and `created_at`. Replies in `cto-mailbox/outbox/<thread_id>-t<NN>.md` (written only when `expect_reply: true`) declare `thread_id`, `in_reply_to`, `recipient`, `turn`, `max_turns`, `status` (`answered | needs-clarification | work-order-queued | escalated-hitl`), `work_order_ref`, `hitl_ref`, and `created_at`. When `turn >= max_turns` without resolution (or a `locked`/`manual` box is targeted), escalate to `development-queue/human-in-the-loop/` and archive the processed inbox message.

## 3. Context-Driven Role Split (No Separate CPO Loop)
- **Deterministic Contract Reading (`aquila-read` skill):** Runs `scripts/read-context.mjs` to auto-switch between `mode: full` (`<= 100 KB`) and `mode: level-1` (`Purposes + Libraries + Slices` + sublevel manifest, drilling down via `--slices` / `--capabilities`).
- **Interactive & Async Planning (`aquila-cto` skill):** Owns `Purposes + Slices + Libraries` on `dev` (supporting "Purposes Altitude" outcome conversations and fresh-context second opinions), triages `human-in-the-loop/` and `cto-mailbox/inbox/`, and enqueues work orders in `agentic-development/development-queue/queue/`.
- **Scheduled Execution (`aquila-cteo` skill):** Claims one runnable work order from `queue/` into `in-progress/`, locks via `-plan.md` on `dev` (preserving valid YAML frontmatter + mandatory H2 headings), executes `slice-agent`/`library-agent` builds + glue inside `c:\Aquila\repositories\aquila-first-cteo`, and routes to `completed/` or `human-in-the-loop/`.
