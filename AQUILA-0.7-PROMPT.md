You are upgrading the **Aquila** framework repository (`DavidAlberici/aquila`) from **`0.6.20261226`** to **`0.7.<YYYYMMDD>`** (use today's actual date in `YYYYMMDD` format, following Aquila's `<major>.<minor>.<YYYYMMDDXX>` versioning scheme).

Read the existing repository first (`README.md`, `SET-UP.md`, `aquila-rules.md`, `AGENTS.md`, `protocol/**`, `.agent/skills/**`, `packages/aquila-command-center/**`, and `showcases/**`) so every change preserves Aquila's crisp, zero-dependency `.mjs` tooling, strict YAML frontmatter contracts, mandatory H2 Markdown skeletons, and Command Center aesthetic.

---

## 1. Architectural Vision & Theme of Aquila `0.7`

Aquila `0.6` coupled **static slice/purpose architecture** with a **specific hardcoded org-chart Way of Working** (`CTO -> development-queue/ -> CTEO` + `cto-mailbox/`).

In **`0.7`**, decouple Aquila into two clean, modular halves while making multi-agent orchestration both simpler and more flexible:

1. **`Aquila Core` (The Architecture & Context Layers — zero WoW assumptions):**
   - Owns `aquila-rules.md` (stack adapter + black-box invariants ONLY), `aquila-purposes.md` (Purposes + progressive Use Cases + optional `actors`), optional `aquila-personas/*.md`, `aquila-slices/`, and `aquila-libraries/`.
   - Owns **Canonical Context Layers** (`product`, `personas`, `architecture`, `box:<name>`), enforced deterministically by `aquila-read` (`read-context.mjs`) and a new CLI-agnostic git-diff/hook verifier (`layer-guard.mjs`).
   - Owns `aquila-command-center` (visualizer + `--lint`).
   - **Standalone Guarantee:** A team using **Core Only** needs **zero** `agentic-development/` folder, **zero** queues, **zero** `<repo-cteo>` worktree, and **zero** `-plan.md` locks. They can build features via normal PRs, manual coding, or any single IDE agent while still getting full context blindfolding (`aquila-read`), contract linting (`--lint`), and `aquila-map.html`.

2. **`Aquila Flow` (The Optional Agentic Way of Working — lives under `agentic-development/`):**
   - **Erases `cto-mailbox/` completely** and **absorbs `development-queue/`** into **one unified per-agent queue mechanism**: `agentic-development/queues/<agent_id>/{pending,in-progress,done}/` plus a single shared HITL inbox `agentic-development/queues/human/{pending,done}/`.
   - Separates **"the Mailman"** (deterministic plumbing in a zero-dependency Node script `aquila-step.mjs` configured by `agentic-development/aquila-flow.md`) from **"the Brain"** (clean, single-purpose skills with zero `if/else` personality bleed: `aquila-product`, `aquila-cto`, `aquila-cteo`, `aquila-persona`, plus user-defined custom agents).
   - Ships **Convention-over-Configuration Flow Presets** (`core-only`, `solo-tech`, `solo-business`, `enterprise`).
   - Adds a **git-ignored local Human Profile (`aquila-user.local.md`)** so technical and business co-founders can share the exact same Git repository while getting interactive routing, tone, and HITL explanations adapted to their profile—without ever affecting headless background loops.

---

## 2. Detailed Specification by Component

### A. `Aquila Core` — Contracts, Canonical Layers & `layer-guard.mjs`

#### A1. Strip Flow/WoW out of `aquila-rules.md`
Update `protocol/aquila-rules.md`, `protocol/aquila-rules-repo-lite.md`, and root `aquila-rules.md`:
- `## 1. Project Stack Adapter`: Keep `Stack & DB`, `Host Glue Layer`, `Public Barrels`, `Purposes & Use Cases Catalog (Optional)`, `Personas Catalog (Optional)` (`aquila-personas/*.md`), `Migrations & Tests`, `Legacy Folders`. Move `Worktrees` and `Queues` out of Core `aquila-rules.md` into `agentic-development/aquila-flow.md`!
- `## 2. Core Invariants`:
  1. Flat folders & machine-parseable YAML frontmatter + mandatory H2 skeletons (`Slice`, `Capability`, `Library`, `Purposes & Use Cases`, and optional `Persona`).
  2. Unified `own_capabilities` rule from `0.6` (preserved 100%).
  3. Strict Black-Box & Family Boundaries (**Parent**, **Direct Children**, **Siblings** via explicit `calls: [{ slice, symbols }]`; `<5-char>_` isolated DB entities; `index.ts` public barrels).
  4. Governance `policy` frontmatter on slices/libraries (`preset: fully-automated | migration-gated | plan-gated | locked`, optional `instructions`) remains valid Core governance metadata (rendered in Governance Atlas; enforced at runtime whenever Aquila Flow is active).
- `## 3. Canonical Context Layers (`aquila-read`)`: Document the 4 Core layers instead of CTO/CTEO loops (merely noting that optional `Aquila Flow` orchestration lives in `agentic-development/aquila-flow.md` if installed).

#### A2. Progressive Optional `aquila-personas/` Contract (Core)
Add `protocol/templates/aquila-persona-template.md` and linter/scanner support for optional `aquila-personas/<persona_slug>.md`:
- **Zero ceremony on Day 1:** Completely optional directory (like `use_cases:` in `0.6`).
- **YAML Frontmatter (single source of truth):**
  - `persona`: required kebab-case slug matching `<persona_slug>` filename.
  - `title`: required human-readable name/role (e.g., `"First-Time Retail Buyer"`).
  - `actor`: optional kebab-case actor slug; if `aquila-purposes.md` declares top-level `actors: [...]`, `--lint` validates `actor` is in `actors`.
  - `summary`: required string `<= 300` chars.
  - `focus_use_cases`: optional `string[]` of `use_cases` slugs (if omitted, implicitly covers all Use Cases matching `actor`, or all Use Cases if `actor` is omitted).
- **Mandatory H2 Headings:**
  - `## Profile & Goals`
  - `## Verification Heuristics & Edge Cases`
- **Guardrail:** Strictly outcome/behavior/UX focused—zero slice names, DB tables, or internal code references (`--lint` should flag slice names if leaked).

#### A3. Canonical Layers in `aquila-read` (`read-context.mjs`) & Shared Layer Spec
Define the canonical layers in `protocol/skills/aquila-read/scripts/` (e.g., `layers-spec.mjs` imported by `read-context.mjs` and `layer-guard.mjs`):

| Layer Flag (`--layer <...>`) | `reads` Scope (Emitted by `read-context.mjs`) | Allowed `writes` Globs (Enforced by `layer-guard.mjs`) | Blindfolded From |
| :--- | :--- | :--- | :--- |
| `product` | `aquila-purposes.md` | *(Read-only for front-door agents unless `--allow-purpose-writes`; proposals go to `queues/cto/`)* | Slices, libraries, capabilities, DBs, internal code |
| `personas` | `aquila-purposes.md` + `aquila-personas/*.md` | `aquila-personas/*.md` (only if authoring personas) + outbound queue messages | Slices, libraries, DBs, internal code |
| `architecture` *(default)* | `aquila-purposes.md` + `aquila-libraries/*/*.md` + `aquila-slices/*/*.md` + `aquila-slices/*/capabilities/*.md` (+ optional `--with-barrels` for `aquila-*/**/index.ts`) | `aquila-purposes.md` + outbound queue messages (e.g. `queues/cteo/pending/*.md`) | Internal slice/library implementation code |
| `box:<name>` | `aquila-rules.md` + target box `.md` contracts & internal files (`aquila-slices/<name>/**` or `aquila-libraries/<name>/**`) + public `index.ts` barrels of its declared `libraries` and family `calls` | Target box files, migrations, host glue (when `implementation` mode), `-plan.md` / `.md` promotion | All other slices'/libraries' internal source code |

- Keep all existing `0.6` `read-context.mjs` flags working (`--slices`, `--use-cases`, `--capabilities`, `--frontmatter-only`, `--max-kb`, `[target-repo]` / `--repo`) and default `--layer` to `architecture` so `0.6` invocations remain backward-compatible.
- Add `--interactive` flag (or opt-in behavior) to `read-context.mjs` that also surfaces `aquila-user.local.md` if present; **never** emit `aquila-user.local.md` when `--interactive` is omitted (so headless runs stay 100% deterministic).

#### A4. Zero-Dependency `layer-guard.mjs` (`protocol/skills/aquila-read/scripts/layer-guard.mjs`)
Build a zero-dependency Node script (using standard Node APIs / glob matching that works on Node 20/22+) supporting two modes:
1. **Git Diff Verification (`--verify-git --layer <layer> [--can-message <q1,q2>] [--repo <path>]`):**
   - Inspects `git status --porcelain` (both tracked changes and untracked new files).
   - Verifies every created/modified/deleted file matches either the layer's allowed `writes` globs OR allowed queue transitions (`agentic-development/queues/<target>/pending/*.md` for `target` in `--can-message`, plus the running agent's own `in-progress/` -> `done/` move).
   - Exits `0` if clean; exits `1` with a clear list of violating paths if out-of-layer mutations occurred (catching both `Edit` tools and sneaky `bash` mutations identically across OpenCode, Claude Code, Codex CLI, and Gemini CLI).
2. **Optional Native CLI Hook Adapter (`--check-hook-stdin`):**
   - Reads `AQUILA_LAYER` (and optional `AQUILA_CAN_MESSAGE`) from `process.env` and tool-call JSON from `stdin` (compatible with Claude Code `PreToolUse` and Gemini CLI `BeforeTool` payloads).
   - Checks target file path against the active layer's `reads` (for read tools) or `writes` (for write/edit tools); exits `2` with an explanatory message on `stderr` if forbidden, or `0` if allowed/not applicable. Document in `SET-UP.md` how OpenCode (`opencode.json` permissions) and Codex (`config.toml` profiles) can optionally mirror these globs too.

---

### B. `Aquila Flow` — Unified Queues, `aquila-flow.md`, `aquila-step.mjs`, Skills & Presets

#### B1. Erase `cto-mailbox/` & Replace `development-queue/` with Unified `queues/`
1. Delete `protocol/templates/cto-mailbox/**` and `protocol/templates/cto-mailbox-message-template.md`.
2. Standardize `Aquila Flow` directory structure under `agentic-development/`:
   ```text
   agentic-development/
   ├── aquila-flow.md                 # Active Flow preset, agent roster, and Flow invariants
   └── queues/
       ├── cto/                       # {pending, in-progress, done}
       ├── cteo/                      # {pending, in-progress, done}
       ├── persona-qa/                # {pending, in-progress, done} (optional / preset-dependent)
       └── human/                     # {pending, done} — single shared HITL inbox for ALL agents
   ```
3. Create unified envelope templates in `protocol/templates/`:
   - `queue-message-template.md` (for `proposal`, `bug-report`, `question`, `hitl-escalation`)
   - `work-order-template.md` (updated for `0.7` as a `queues/cteo/` message using the exact same base envelope + build fields!)

   **Unified Queue Envelope YAML Frontmatter:**
   ```yaml
   ---
   id: "YYYY-MM-DD-NN-slug"           # required; matches filename without .md
   from: "<agent-id | human>"         # required
   to: "<agent-id | human>"           # required; matches target queue folder
   type: "work-order"                 # proposal | bug-report | question | work-order | hitl-escalation
   thread_id: "YYYY-MM-DD-topic-slug" # required; preserved across follow-up turns
   turn: 1                            # required integer >= 1 (incremented on each hop in thread_id)
   max_turns: 3                       # required integer >= 1 (default 3; circuit breaker threshold)
   related_purposes: []               # optional purpose slugs
   related_use_cases: []              # optional use_case slugs
   created_at: "YYYY-MM-DDTHH:mm:ssZ" # required ISO-8601 timestamp

   # Required ONLY when to == "cteo" (type == "work-order"):
   target_slices: []                  # bare snake_case slice names
   target_libraries: []               # bare snake_case library names
   depends_on: []                     # work order ids that must be in queues/cteo/done/ first
   resume_branch: "none"              # "none" or existing feature branch when resuming from HITL

   # Required ONLY when to == "human" (type == "hitl-escalation"):
   audience: "any"                    # product | tech | any (aids co-founder triage)
   reason: "needs-clarification"      # max-turns-exceeded | policy-locked | policy-migration-gated | policy-plan-gated | destructive-db-change | needs-clarification
   return_to: "cto"                   # agent queue that should receive the resolution next
   ---
   ```

#### B2. Non-Floating Hardcoded Flow Invariants
Document and enforce these 5 Flow invariants in `aquila-flow.md`, skills, and `aquila-step.mjs`:
1. **`concurrency: 1` per Agent Queue:** An agent processes at most 1 item at a time (`queues/<agent>/in-progress/` lock). No two agents commit concurrently to `dev` without fast-forward safety.
2. **Single-Threaded `cteo` in `<repo-cteo>`:** Only `cteo` executes code/migrations/tests inside the isolated `<repo-cteo>` git worktree.
3. **Single Owner for `-plan.md` Locks:** **Only `cteo`** creates `*-plan.md` slice/library locks on `dev` when claiming a work order into `queues/cteo/in-progress/`, and promotes `-plan.md` -> `.md` when merging to `dev`. (`cto` NEVER creates `-plan.md` files directly—removing all ambiguity.)
4. **Single-Writer Ownership of `aquila-purposes.md` & Slice Specs:** Only `cto` mutates `aquila-purposes.md` on `dev` (or schedules atomic `aquila-purposes.md` + capability frontmatter graduation inside a `cteo` work order). Upstream agents (`product`, `persona-qa`, custom ingestion agents like `confluence-sync`) **never** directly edit `aquila-purposes.md` or slice contracts—they drop `proposal` or `bug-report` envelopes into `queues/cto/pending/`.
5. **Mandatory Circuit Breaker:** Any queue item with `turn > max_turns` (or touching a `policy.preset: locked` box without explicit human sign-off) is routed straight to `queues/human/pending/` (`reason: max-turns-exceeded` / `policy-locked`).

#### B3. Declarative `aquila-flow.md` & Deterministic Mailman Runner (`aquila-step.mjs`)
1. **`agentic-development/aquila-flow.md` schema:**
   ```yaml
   ---
   preset: "solo-tech"                # solo-tech | solo-business | enterprise | custom
   worktree: "../<repo>-cteo"         # isolated implementation worktree path for cteo
   agents:
     - id: cto
       skill: aquila-cto
       layer: architecture
       trigger: interactive-or-cron   # interactive | cron | interactive-or-cron | manual
       can_message: [cteo, human]
     - id: cteo
       skill: aquila-cteo
       layer: implementation
       uses_worktree: true
       trigger: cron
       can_message: [human]           # or [persona-qa, human] when persona-qa is active
   ---
   ```
2. **Mailman Script (`protocol/skills/aquila-flow/scripts/aquila-step.mjs`):**
   - Zero-dependency Node CLI:
     `node .agent/skills/aquila-flow/scripts/aquila-step.mjs <agent-id> [--runner opencode|claude|codex|gemini|dry-run] [--repo <path>]`
   - Responsibilities handled deterministically in Node (so LLMs don't have to manage queue plumbing):
     1. Parse `agentic-development/aquila-flow.md` and locate `<agent-id>`.
     2. Check `queues/<agent-id>/in-progress/`. If non-empty, exit `0` (`BUSY: single-worker lock active`).
     3. Find oldest eligible `.md` item in `queues/<agent-id>/pending/` (for `cteo`, check `depends_on` are all in `queues/cteo/done/` and none of `target_slices` / `target_libraries` currently have an active `*-plan.md` lock on `dev`). If none, exit `0` (`IDLE`).
     4. **Circuit Breaker Check:** Parse frontmatter; if `turn > max_turns`, rewrite `to: human`, `type: hitl-escalation`, `reason: max-turns-exceeded`, `return_to: <agent-id>`, `git mv` directly to `queues/human/pending/`, commit on `dev`, and exit `0` (**zero LLM tokens spent**).
     5. Move claimed file from `pending/` -> `in-progress/` and commit claim on `dev`.
     6. Assemble blindfolded context via `read-context.mjs --layer <agent.layer>` (**never** loading `aquila-user.local.md`), combine with `.agent/skills/<agent.skill>/SKILL.md` + the claimed message + prior thread messages matching `thread_id`.
     7. Invoke the selected `--runner` CLI (or print the assembled prompt bundle in `--runner dry-run` / `prepare` mode so agent schedulers like `/schedule` can also use `aquila-step.mjs --prepare` + `--finalize`!).
        - *Important:* Supporting `--prepare <agent-id>` (steps 1–6, outputting the claimed file & context) and `--finalize <agent-id>` (step 8: verifying `layer-guard.mjs` + `--lint`, moving `in-progress/` -> `done/`, and committing) makes `aquila-step.mjs` work **both** as an OS cron wrapper (`--runner opencode|claude|codex|gemini`) **and** inside in-IDE agent schedulers!
     8. Verify writes via `layer-guard.mjs --verify-git` (and `--lint`), move `in-progress/<file>` -> `done/<file>` (unless already moved to `queues/human/pending/`), and commit cleanly.

#### B4. Focused, Single-Purpose Skills (`protocol/skills/` & `.agent/skills/`)
Eliminate `if/else` personality flags inside skills. Provide clean, focused skills:
1. **`aquila-read` (Core):** Deterministic context reader (`read-context.mjs`) + write/hook guard (`layer-guard.mjs`).
2. **`aquila-flow` (Flow):** Houses `aquila-step.mjs` (`--runner`, `--prepare`, `--finalize`) and explains how to run a queue tick or inspect Flow pipeline status.
3. **`aquila-product` (Flow — `--layer product`):**
   - Pure product/outcomes partner. Reads **only** `--layer product` (`aquila-purposes.md`). Physically blindfolded from slices, libraries, DB prefixes, and code.
   - Collaborates with the user on Purposes, Use Cases, Actors, and verifiable `acceptance` bullets.
   - Does **not** edit slice files or `aquila-purposes.md` directly when slices exist; once the user confirms an outcome/Use Case, writes a clean `type: proposal` message into `agentic-development/queues/cto/pending/` and commits.
4. **`aquila-cto` (Flow — `--layer architecture`):**
   - 100% architectural & product-to-slice planner (`Purposes & Use Cases <-> Libraries & Slices`).
   - Operates in two triggers using the exact same technical brain:
     - **Interactive mode:** For technical users designing slices/purposes directly and queuing work orders into `queues/cteo/pending/`, or unblocking `queues/human/pending/`.
     - **Queue consumer mode (`queues/cto/`):** Processes one `proposal` (from `aquila-product` or custom discovery agents like `confluence-sync`) or `bug-report` (from `persona-qa`), updates `aquila-purposes.md` safely (scheduling atomic graduation inside the work order if needed), emits `type: work-order` file(s) to `queues/cteo/pending/` (incrementing `turn` on `thread_id`), or escalates genuinely ambiguous product decisions to `queues/human/pending/` (`audience: product`).
5. **`aquila-cteo` (Flow — `--layer box:<name>` in `<repo-cteo>`):**
   - Updated from `0.6` to consume `agentic-development/queues/cteo/`, solely own `-plan.md` creation/promotion, run `aquila-command-center --lint` before promoting, fast-forward `dev`, optionally emit a verification trigger to `queues/persona-qa/pending/` if `persona-qa` is in `can_message`, and route blocked tasks to `queues/human/pending/` with explicit `audience` (`tech` for migrations/build failures, `product` or `any` for policy/business blocks) and `reason`.
6. **`aquila-persona` (Flow — `--layer personas`):**
   - Black-box QA verifier. Loads `--layer personas` (`aquila-purposes.md` + `aquila-personas/*.md`), exercises target Use Case `acceptance` criteria against the live running app (via browser/HTTP/CLI tools configured in the repo, NEVER reading slice source code or DB tables directly).
   - On failure or UX friction, writes a `type: bug-report` message (`related_use_cases`, steps to reproduce, failed acceptance bullet, `turn + 1`) to `queues/cto/pending/`. On 100% pass, marks verification complete in `done/`.

#### B5. Presets (`protocol/presets/`)
Create ready-to-copy preset definitions under `protocol/presets/`:
1. **`core-only/`**: Instructions/manifest installing only `Aquila Core` (`aquila-rules.md`, `aquila-read`, Command Center). No `agentic-development/`.
2. **`solo-tech/`**: `aquila-flow.md` with `cto` (interactive) -> `cteo` (cron in `<repo-cteo>`) + `human` queue.
3. **`solo-business/`**: `aquila-flow.md` with `product` (interactive front door) -> `cto` (cron) -> `cteo` (cron in `<repo-cteo>`) -> `persona-qa` (cron black-box verifier) + `human` queue.
4. **`enterprise/`**: `aquila-flow.md` with an example upstream `requirements-sync` agent stub (e.g. Confluence/Jira -> `queues/cto/`) -> `cto` -> `cteo` -> `persona-qa` + `human` queue, paired with `plan-gated` / `migration-gated` governance guidance.

---

### C. Git-Ignored Local Human Profile (`aquila-user.local.md`)

1. Add `aquila-user.local.md` to root `.gitignore` (and tell `SET-UP.md` to add it to target `<repo>/.gitignore`).
2. Create `protocol/templates/aquila-user.local-template.md`:
   ```yaml
   ---
   name: "<Your Name>"
   profile: "tech"                    # business | tech | custom
   default_skill: "aquila-cto"        # aquila-product | aquila-cto
   detail_level: "concise"            # concise | deep
   ---
   # Optional freeform instructions on how interactive agents should communicate with you
   ```
3. Update `protocol/AGENTS-snippet.md` (providing both a **Core-Only** snippet and a **Core + Flow** snippet):
   - **Interactive Chats Only:** Check if `aquila-user.local.md` exists:
     - Route generic open-ended feature requests to `default_skill` (`aquila-product` for a business co-founder vs `aquila-cto` for a tech co-founder—even on the exact same shared Git repo!).
     - Adapt tone, vocabulary, and level of architectural detail to `profile` and `detail_level` when answering questions across any skill.
     - When triaging `queues/human/pending/`, highlight items matching the user's `profile` (`audience: product` vs `audience: tech`) and explicitly warn a `business` user before they approve a `tech` migration/architecture escalation.
   - **Strict Guardrails:**
     1. **Headless Immunity:** Background executions (`aquila-step.mjs`, cron `cto` / `cteo` / `persona-qa`) MUST NEVER read `aquila-user.local.md`. Contract YAML, work orders, and code commits must remain 100% deterministic regardless of whose machine runs the loop.
     2. **Zero-Ceremony Fallback:** If `aquila-user.local.md` does not exist, proceed seamlessly using repo defaults without blocking the user.

---

### D. `Aquila Command Center` (`packages/aquila-command-center/`) Updates

Update `scanner/scan.mjs`, `src/types/aquila.ts`, `--lint`, and the React views:

1. **Scanner & Linter (`scanner/scan.mjs`):**
   - Bump version to `0.7.<YYYYMMDD>`.
   - Scan optional `aquila-personas/*.md` (validate YAML frontmatter, `summary <= 300`, mandatory H2s, valid `actor` if `aquila-purposes.md` defines `actors`, valid `focus_use_cases` slugs).
   - Detect Flow mode:
     - If `agentic-development/` is absent -> `flowMode: "core-only"` (zero errors or warnings for missing queues!).
     - If `agentic-development/queues/` (and optional `aquila-flow.md`) exists -> `flowMode: "flow"`, parsing the configured `agents` graph (`id`, `skill`, `layer`, `can_message`, `trigger`) and scanning all `queues/<target>/{pending,in-progress,done}/*.md` + `queues/human/{pending,done}/*.md`.
     - *(Backward-compatibility grace)*: If an older `0.6` repo still has `agentic-development/development-queue/`, either map it gracefully into a synthesized `cteo` + `human` queue view with a deprecation notice in `--lint`, or report a clear migration hint.
   - Lint `0.7` queue envelopes (`id`, `from`, `to`, `type`, `thread_id`, `turn`, `max_turns`, `cteo` build fields when `to: cteo`, valid target queue names).

2. **UI Views (`packages/aquila-command-center/src/`):**
   - **`App.tsx` / Navigation:** If `flowMode === "core-only"`, **hide** the Execution Queue / Flow tab cleanly so Core-Only adopters get a pure architecture & product atlas with zero dead UI.
   - **Evolve `ExecutionQueueView.tsx` (Flow & Queues View):**
     - Render the active **Agent Pipeline Bar / DAG** from `aquila-flow.md` (showing each agent's `id`, bound Core `layer` badge, `can_message` arrows, and live `pending` / `in-progress` / `done` badge counts) alongside the **`queues/human/` HITL Inbox** (with `audience: product | tech | any` and `reason` pills).
     - Allow filtering queue items by target agent (`All`, `human`, `cto`, `cteo`, `persona-qa`, etc.) and inspecting full message frontmatter (`from -> to`, `thread_id`, `turn / max_turns`) + Markdown body in the detail drawer.
   - **`PurposesDashboard.tsx` & `PurposeDetailView.tsx`:** Display linked Personas (via `focus_use_cases` or matching `actor`) on Use Cases when `aquila-personas/` exists.

3. **Build & Verify:** Run `npm test` / `npm run build` inside `packages/aquila-command-center` and verify `--lint` and `--out` HTML generation succeed with zero errors.

---

### E. Showcases, Self-Dogfooding & Documentation

1. **Migrate Showcases (`showcases/`):**
   - **`showcases/mid-size-commerce/`:** Upgrade `aquila-rules.md` to `0.7.<YYYYMMDD>`, add 2–3 realistic `aquila-personas/*.md` (e.g., `guest-shopper.md`, `store-merch-admin.md`), add `agentic-development/aquila-flow.md` (`preset: solo-business`), migrate `development-queue/` into `agentic-development/queues/{cto,cteo,persona-qa,human}/` with rich `0.7` thread examples, verify `--lint` passes, and regenerate `aquila-map.html`.
   - **`showcases/big-size-enterprise/`:** Upgrade `aquila-rules.md` to `0.7.<YYYYMMDD>`, add `agentic-development/aquila-flow.md` (`preset: enterprise` including an upstream `confluence-sync` discovery agent -> `cto` -> `cteo` -> `persona-qa` + `human`), migrate `development-queue/` items into `queues/`, verify `--lint` passes, and regenerate `aquila-map.html`.
   - Update `showcases/README.md` explaining how the showcases demonstrate `0.7` Core + Flow presets.

2. **Sync Root Dogfood Files in `DavidAlberici/aquila`:**
   - Keep `.agent/skills/` synchronized with `protocol/skills/` (`aquila-read`, `aquila-flow`, `aquila-product`, `aquila-cto`, `aquila-cteo`, `aquila-persona`, plus existing `create-session-summary`).
   - Update root `aquila-rules.md`, `AGENTS.md`, and `.gitignore` (`aquila-user.local.md`).

3. **Update `README.md` & `SET-UP.md`:**
   - Clearly present the **`Aquila Core` vs `Aquila Flow`** split right at the top:
     - **Path 1: Adopt `Aquila Core` Only** (5-minute setup: `aquila-rules.md`, `aquila-slices/`, `aquila-read`, Command Center—bring your own workflow).
     - **Path 2: Add `Aquila Flow`** (pick `solo-tech`, `solo-business`, or `enterprise` preset; optional `aquila-user.local.md` for multi-founder teams; schedule `aquila-step.mjs`).
   - Include a crisp **`0.6 -> 0.7` Upgrade Guide** in `SET-UP.md` (splitting Flow rules from `aquila-rules.md` into `agentic-development/aquila-flow.md`, deleting `cto-mailbox/`, moving `development-queue/{queue,in-progress,completed,human-in-the-loop}` to `queues/cteo/{pending,in-progress,done}` and `queues/human/pending`, updating `.agent/skills/`, and adding `aquila-user.local.md` to `.gitignore`).

---

## 3. Execution & Verification Checklist

Before finishing, verify all of the following:
1. Run `read-context.mjs` across `--layer product`, `--layer personas`, `--layer architecture`, `--layer architecture --use-cases <slug>`, and `--layer box:<slice>` against `showcases/mid-size-commerce` and confirm deterministic output and blindfolds.
2. Test `layer-guard.mjs --verify-git` and `--check-hook-stdin` against allowed and disallowed paths for each layer.
3. Test `aquila-step.mjs` (`--prepare` / `--finalize` / `--runner dry-run`, single-worker `in-progress/` lock, and `turn > max_turns` automatic `queues/human/pending/` circuit breaker).
4. Run `aquila-command-center.mjs --lint` on both showcases AND on a temporary `core-only` fixture (no `agentic-development/` directory) to ensure `core-only` passes with 0 warnings/errors and produces a clean `aquila-map.html` with the Flow tab hidden.
5. Regenerate `showcases/mid-size-commerce/aquila-map.html` and `showcases/big-size-enterprise/aquila-map.html`, ensure `packages/aquila-command-center` builds cleanly, and verify no stale `0.6.20261226` or `cto-mailbox` references remain outside historical release changelog bullets.
6. Remove `AQUILA-0.7-PROMPT.md` from the repository root once all `0.7` changes and verifications above are complete.
