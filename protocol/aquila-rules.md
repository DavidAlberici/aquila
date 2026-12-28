## Aquila Version
0.7.20261228 (Full Framework Reference — **Aquila Core**: Three-Altitude Product-to-Code Contracts [`Purposes -> Optional Use Cases -> Slices & Capabilities`] + Optional `aquila-personas/` + Unified `own_capabilities` Rule + Canonical Context Layers [`product`, `personas`, `architecture`, `box:<name>`] enforced by `aquila-read` (`read-context.mjs` + `layer-guard.mjs`); Zero Way-of-Working Assumptions — optional **Aquila Flow** orchestration lives in `agentic-development/aquila-flow.md`)

## 1. Project Stack Adapter (Configure Per Target Repository)
- **Stack & DB:** `<e.g., Next.js App Router TypeScript monolith; PostgreSQL>` *(architecture mode: `monolith` such as Next.js, Remix, Django, Rails, FastAPI + SPA)*
- **Host Glue Layer:** `app/` *(routing, layouts, auth guards, cron/API triggers — outside Aquila boxes; `layer-guard.mjs` reads the backticked paths on this line)*
- **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts`
- **Purposes & Use Cases Catalog (Optional):** `aquila-purposes.md` *(repo root; unlimited-depth outcome-only tree of Product Purposes with optional cross-slice Use Cases and optional top-level `actors`; if omitted, flat purposes are derived from capability frontmatter)*
- **Personas Catalog (Optional):** `aquila-personas/<persona_slug>.md` *(outcome/UX-only black-box personas linked to `actors` and Use Cases; zero ceremony on Day 1)*
- **Migrations & Tests:** `<Flyway + Drizzle (npm run db:pull)>`; tests via `npx jest <target_folder>` *(or any SQL/Document/KV store documented in slice `## Database`)*
- **Legacy Folders:** `<none | slices/, pages/>` *(existing repos only; never imported internally by Aquila slices)*

> **Not in Core:** Worktrees, queues, schedulers, and agent rosters are **Aquila Flow** concerns configured in `agentic-development/aquila-flow.md` (only if Flow is installed). A **Core-Only** repository has **zero** `agentic-development/` folder, queues, `<repo-cteo>` worktree, or `-plan.md` locks.

---

## 2. Core Invariants

### 2.1. Flat Folders & Machine-Parseable Contracts (YAML Frontmatter + Mandatory H2 Skeletons)
1. **Three-Altitude Top-Down Hierarchy (`Why -> What -> How`):** App Owners, the Aquila Command Center, QA/Persona drivers, and AI read **top-down** across three progressive altitudes:
   - **Altitude 1 — Product Purposes (`aquila-purposes.md` tree):** *Why* the product exists (unlimited `children:` nesting).
   - **Altitude 2 — Use Cases (`use_cases:` on Purposes, optional):** *What* an actor can concretely do across one or more slices (optional `actor` + verifiable `acceptance` bullets; zero tech jargon).
   - **Altitude 3 — Slices & Capabilities (`aquila-slices/<name>/`):** *How* the software is sliced, wired, and persisted (`aquila-slice-<name>.md -> capabilities/<slug>.md -> Executable Code`).
   - **Optional lens — Personas (`aquila-personas/*.md`):** *Who* exercises the Use Cases (profiles + verification heuristics for black-box QA).
2. **Flat Disk Layout, Unlimited Logical Nesting:** All slices live flat in `aquila-slices/<slice_name>/`; all libraries live flat in `aquila-libraries/<library_name>/`. Use bare `snake_case` identifiers in frontmatter (`parent: null | <slice_name>`, `children`, `libraries`)—never file paths. Keep every single level (root slices, any parent's direct children, libraries, any `capabilities/` sublevel) `<= 20` items / `<= 100 KB` (`aquila-read` emits non-blocking warnings when exceeded).
3. **YAML frontmatter is the single source of truth** for graph topology, indexing, and governance (never duplicated as prose bullets in the body; every `summary` `<= 300` chars), while **mandatory fixed `##` headings** hold flexible Markdown (SQL, Document/KV schemas, prose, Mermaid, or `None`):
   - **Slice (`aquila-slices/<slice>/aquila-slice-<slice>.md`):** `slice`, `summary`, `parent`, `children`, `calls` (`[{ slice, symbols }]`), `libraries`, `db_prefix` (`^[a-z]{5}_$` or `null`), `policy` (`{ preset, instructions? }`). H2: `## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements`.
   - **Capability (`aquila-slices/<slice>/capabilities/<slug>.md`):** `capability`, `title`, `slice`, `summary`, `use_cases` (optional kebab-case Use Case slugs), `purposes` (optional kebab-case Purpose slugs; `(use_cases.length + purposes.length) >= 1`), `exports`, optional `calls` (subset of slice `calls`). H2: `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue`.
   - **Library (`aquila-libraries/<lib>/aquila-library-<lib>.md`):** `library`, `summary`, `scope` (`frontend | backend | universal`), `libraries`, `exports`, `policy`. H2: `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements`. Zero business logic, zero slice dependencies.
   - **Purposes & Use Cases (`aquila-purposes.md`, optional):** `default_own_capabilities` (optional boolean, default `false`), `actors` (optional `string[]`; validates every `use_case.actor` and `persona.actor`), `purposes: Array<PurposeNode>` where `PurposeNode = { id, title, summary, own_capabilities?, use_cases?: UseCaseNode[], children?: PurposeNode[] }` and `UseCaseNode = { id, title, summary, actor?, acceptance? }` (`id` globally unique across **both** Purposes and Use Cases). H2: `## Vision & Notes`.
   - **Persona (`aquila-personas/<persona_slug>.md`, optional):** `persona` (required kebab-case slug matching the filename), `title` (required human-readable role, e.g. `"First-Time Retail Buyer"`), `actor` (optional; must be listed in `actors` when `aquila-purposes.md` declares them), `summary` (required, `<= 300` chars), `focus_use_cases` (optional Use Case slugs; when omitted the persona implicitly covers every Use Case matching its `actor`, or every Use Case when `actor` is also omitted). H2: `## Profile & Goals`, `## Verification Heuristics & Edge Cases`.
4. **Outcome-Only Guardrail:** Everything in `aquila-purposes.md` and `aquila-personas/*.md` (Purposes, Use Cases, `acceptance`, personas, Vision notes) stays strictly user/business-outcome and UX focused—never stack names, slice names, database tables, prefixes, or internal code references (`--lint` flags leaked slice names). Product contracts connect to technical architecture strictly via structured capability frontmatter links.
5. **Traceability:** `date-updated` is inferred from git history; generated files start with `@aquila-file`, `@aquila-parent`, and `@aquila-capabilities` header comments.

### 2.2. Unified `own_capabilities` Rule (Single Attachment Gate — preserved 100% from `0.6`)
A Purpose accepts direct `purposes: [<purpose-id>]` links from Capabilities **iff** its effective `own_capabilities` is `true`:
- An explicit `own_capabilities: true | false` on the Purpose always governs.
- Otherwise, a Purpose with non-empty `children` **or** non-empty `use_cases` defaults to top-level `default_own_capabilities` (default `false`), while a bare leaf Purpose (no `children`, no `use_cases`) defaults to `true` for zero-ceremony Day-1 projects.
- When a capability links to `use_cases`, the owning Purpose and its ancestors are inferred automatically—never redundantly list them in `purposes`. A Purpose's enabling capabilities, enabling slices, and total use cases are computed deterministically as the unique union across its own direct capabilities, all capabilities linked to its `use_cases`, and all descendant `children`.

### 2.3. Strict Black-Box & Family Boundaries
- Each slice owns isolated `<5-char>_` persistence entities (or `db_prefix: null` if stateless; zero cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via its `index.ts` public barrel.
- Slices interact via `index.ts` ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `parent`)—no cousins. Every outbound interaction is declared in `calls: [{ slice, symbols }]` in both the slice and the calling capability.
- **Blindfold:** Any agent operating above `box:<name>` (product, personas, architecture) NEVER reads or edits internal slice/library code—only the contracts its layer emits (see §3).

### 2.4. Governance `policy` Frontmatter (Core Metadata)
Declared as `policy.preset` on each slice/library (defaults to **`fully-automated`** when omitted) and rendered in the Command Center Governance Atlas; enforced at runtime by whatever Way of Working builds the box (Aquila Flow agents, human PR reviewers, or IDE agents):
1. **`fully-automated` *(Default)*:** Autonomous end-to-end implementation (destructive drops or legacy/shared DB edits still require human approval).
2. **`migration-gated`:** Code/UI autonomous; DB schema migrations or breaking `index.ts` changes require recorded human approval.
3. **`plan-gated` *(review-required)*:** A `-plan.md` draft must be human-reviewed before implementation.
4. **`locked` *(manual)*:** Protected box; no autonomous implementation without an explicit human unlock decision.
5. **`policy.instructions`:** Optional plain-English guardrails enforced alongside the preset.

---

## 3. Canonical Context Layers (`aquila-read`)
Aquila Core defines **four deterministic context layers**. `read-context.mjs --layer <layer>` emits exactly a layer's `reads`; `layer-guard.mjs` verifies its `writes` (git diff, CLI-agnostic) and optionally pre-flights tool calls via native CLI hooks. Both import one shared spec (`layers-spec.mjs`).

| Layer (`--layer`) | `reads` (emitted by `read-context.mjs`) | Allowed `writes` (enforced by `layer-guard.mjs`) | Blindfolded From |
| :--- | :--- | :--- | :--- |
| `product` | `aquila-purposes.md` | *(none unless `--allow-purpose-writes`)* | Slices, libraries, capabilities, DBs, host glue, internal code |
| `personas` | `aquila-purposes.md` + `aquila-personas/*.md` | `aquila-personas/*.md` | Slices, libraries, DBs, host glue, internal code |
| `architecture` *(default)* | `aquila-purposes.md` + library, slice & capability contracts (+ `--with-barrels` for `aquila-*/<box>/index.*`) | `aquila-purposes.md` | Internal slice/library implementation code |
| `box:<name>[,<name>]` | `aquila-rules.md` + target box contracts & internal files + public barrels of its declared `libraries` and family `calls` | Target box files (incl. `-plan.md` / `.md` promotion), migrations, host glue (implementation mode) | All other slices'/libraries' internal source code |

- **Backward compatibility:** `--layer` defaults to `architecture`, so every `0.6` invocation (`--slices`, `--use-cases`, `--capabilities`, `--frontmatter-only`, `--max-kb`, `[target-repo]` / `--repo`) behaves identically (auto-switching `mode: full` / `mode: level-1` + sublevel manifest).
- **Headless immunity:** `read-context.mjs` emits the git-ignored local human profile `aquila-user.local.md` **only** with `--interactive`; automated/background runs never see it, keeping outputs 100% deterministic regardless of whose machine runs them.
- **Verification:** `layer-guard.mjs --verify-git --layer <layer>` inspects `git status --porcelain` (tracked + untracked) and exits `1` listing every out-of-layer path; `--check-hook-stdin` reads `AQUILA_LAYER` + a Claude Code `PreToolUse` / Gemini CLI `BeforeTool` payload and exits `2` when a tool call would cross the layer.
- **Optional Aquila Flow:** If installed, multi-agent orchestration (agent roster, per-agent queues under `agentic-development/queues/`, the `human` HITL inbox, worktrees, and the `aquila-step.mjs` Mailman) is configured in `agentic-development/aquila-flow.md`; Flow agents bind to these same Core layers and add only outbound queue transitions (`--can-message`).

---

## 4. Deterministic Visualizer & Linter Guarantees (`aquila-command-center --lint`)
A zero-dependency scanner deterministically renders every Command Center view (**CTO Topology**, **Purposes & Use Cases + Purpose Pages with linked Personas**, **Slice & Capability Pages**, **Governance & DB Atlas**, and—only when Flow is present—the **Flow & Queues** view) and lints:
1. `parent` / `children` symmetry, globally unique Purpose **and** Use Case IDs, and valid `use_case.actor` / `persona.actor` values when `actors` is declared.
2. Every `slice.calls[].slice` is a direct parent, direct child, or sibling (no cousin edges); every `capability.calls` entry is a subset of its slice `calls`; every called symbol exists in the target slice's aggregated capability `exports`.
3. `db_prefix` matches `^[a-z]{5}_$` (or `null`) and is unique; every capability declares `>= 1` valid product link (never a Purpose ID in `use_cases` or a Use Case ID in `purposes`) and never attaches directly to a Purpose whose effective `own_capabilities` is `false`.
4. Optional personas: valid frontmatter, `summary <= 300`, mandatory H2s, valid `actor` and `focus_use_cases`, and zero leaked slice names.
5. **Core-Only repositories** (no `agentic-development/`) report **zero** Flow errors or warnings; Flow repositories additionally get queue-envelope linting, and legacy `0.6` `development-queue/` / `cto-mailbox/` folders receive a migration hint.
