## Aquila Version
0.7.20261228 (Repo-Lite, `aquila-first` dogfood — **Aquila Core**: Three-Altitude `Purposes -> Optional Use Cases -> Capabilities` + Optional `aquila-personas/` + Unified `own_capabilities` Rule + Canonical Context Layers [`product`, `personas`, `architecture`, `box:<name>`] via `aquila-read`; Zero Way-of-Working Assumptions — optional Aquila Flow lives in `agentic-development/aquila-flow.md`)

## 1. Project Stack Adapter
- **Stack & DB:** `TypeScript + Vite + React + Node.js CLI (packages/aquila-command-center/) + zero-dependency Node.js skill scripts (protocol/skills/); Stateless local file scanner (no database, db_prefix: null)`
- **Host Glue Layer:** `packages/aquila-command-center/bin/` (CLI entrypoint, Vite dev server, and `--lint` runner) and `packages/aquila-command-center/src/` (React SPA shell).
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts` (when using Aquila boxes).
- **Purposes & Use Cases Catalog (Optional):** `aquila-purposes.md`.
- **Personas Catalog (Optional):** `aquila-personas/<persona_slug>.md` (none yet).
- **Migrations & Tests:** No DB migrations (stateless); tests, typecheck & build via `npm --prefix packages/aquila-command-center test`, `npm --prefix packages/aquila-command-center run typecheck`, and `npm --prefix packages/aquila-command-center run build`.
- **Legacy Folders:** `none` (pure protocol docs in `protocol/`, showcases in `showcases/`, and private dev metadata in the git-ignored `agentic-development/` are outside Aquila boxes).

## 2. Core Invariants
1. **Flat Folders & Machine-Parseable Contracts (YAML Frontmatter + Mandatory H2 Skeletons):**
   - Slices live flat in `aquila-slices/<name>/` (`aquila-slice-<name>.md` + `capabilities/<slug>.md`) with unlimited logical nesting via bare `snake_case` `parent` / `children` names (keep each single level `<= 20` items / `<= 100 KB`). Libraries live flat in `aquila-libraries/<name>/` (`aquila-library-<name>.md`, zero business logic, zero slice dependencies).
   - **YAML frontmatter is the single source of truth** for metadata (never duplicated as prose bullets; `summary` <= 300 chars):
     - **Slice:** `slice`, `summary`, `parent`, `children`, `calls` (`[{ slice, symbols }]`), `libraries`, `db_prefix` (`^[a-z]{5}_$` or `null`), `policy` (`{ preset, instructions? }`). H2: `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements`.
     - **Capability:** `capability`, `title`, `slice`, `summary`, `use_cases` and/or `purposes` (`(use_cases.length + purposes.length) >= 1`), `exports`, optional `calls`. H2: `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
     - **Library:** `library`, `summary`, `scope` (`frontend | backend | universal`), `libraries`, `exports`, `policy`. H2: `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`.
     - **Purposes & Use Cases (`aquila-purposes.md`, optional):** `default_own_capabilities`, optional `actors: [<actor>, ...]`, and recursive `purposes: [{ id, title, summary, own_capabilities?, use_cases?: [{ id, title, summary, actor?, acceptance? }], children? }]` (`id` globally unique across all Purposes & Use Cases). H2: `## Vision & Notes`.
     - **Persona (`aquila-personas/<persona_slug>.md`, optional):** `persona` (kebab-case slug = filename), `title`, optional `actor` (validated against `actors`), `summary`, optional `focus_use_cases` (defaults to every Use Case matching `actor`, or all Use Cases). H2: `## Profile & Goals`, `## Verification Heuristics & Edge Cases`.
   - **Outcome-Only Guardrail:** `aquila-purposes.md` and `aquila-personas/*.md` stay strictly user/business-outcome and UX focused (zero stack names, slice names, DB tables, or implementation details).
2. **Unified `own_capabilities` Rule:** A capability may link directly via `purposes:` ONLY to Purposes whose effective `own_capabilities` is `true` (explicit value governs; Purposes with `children` or `use_cases` default to `default_own_capabilities` = `false`; bare leaf Purposes default to `true`). Owning/ancestor Purposes of linked `use_cases` are inferred automatically.
3. **Strict Black-Box & Family Boundaries:**
   - Each slice owns isolated `<5-char>_` persistence entities (no cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices interact ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`), explicitly listed in `calls` (`slice` + imported `symbols`) in both the slice and calling capability frontmatter.
   - **Blindfold:** Agents above `box:<name>` NEVER read or edit internal slice/library code—only the contracts their layer emits via `aquila-read`.
4. **Governance `policy` Frontmatter:** Every slice/library declares `policy.preset` (`fully-automated` default, `migration-gated`, `plan-gated` [`review-required`], `locked` [`manual`], plus optional `policy.instructions`). Rendered in the Governance Atlas and enforced at runtime whenever Aquila Flow is active (or by human reviewers otherwise).

## 3. Canonical Context Layers (`aquila-read`)
- **`product`** — reads `aquila-purposes.md`; writes nothing (front-door proposals only).
- **`personas`** — reads `aquila-purposes.md` + `aquila-personas/*.md`; writes `aquila-personas/*.md`.
- **`architecture`** *(default)* — reads purposes + library/slice/capability contracts (`--with-barrels` adds public `index.*`); writes `aquila-purposes.md`.
- **`box:<name>`** — reads `aquila-rules.md` + the target box's contracts & internal files + public barrels of its declared `libraries` / family `calls`; writes the target box, migrations, and host glue (implementation mode).
- Load context with `node .agent/skills/aquila-read/scripts/read-context.mjs --layer <layer>` (add `--interactive` only in human chats to surface the git-ignored `aquila-user.local.md`); verify writes with `node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer <layer>`.
- *(Optional)* **Aquila Flow** orchestration (agent roster, `agentic-development/queues/`, `human` HITL inbox, `<repo-cteo>` worktree, `aquila-step.mjs`) is configured in `agentic-development/aquila-flow.md` when installed.
