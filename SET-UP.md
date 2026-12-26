# Aquila Setup Guide (`0.6.20261226`)

> **One-Prompt Agent Setup:** Paste this into any coding agent inside your target repository:
>
> ```text
> Set up Aquila in this repo following <url>/SET-UP.md
> ```
>
> *(If you are an AI coding agent executing this file, complete Steps 1–5 in order in the target repository. Infer stack details from the repo where possible, and ask the user only for values that cannot be determined.)*

This guide sets up **Aquila `0.6.20261226`** for **greenfield repositories** with deterministic `aquila-read` contract loading, three-altitude **Product Purposes & optional Use Cases** (`Why -> What -> How`) on the **CTO** radar, the asynchronous **CTO (planner) → CTEO (background executor)** pipeline, the `cto-mailbox/` extension hook, and the interactive **Aquila Command Center** (`aquila-map.html`).

> **Existing / Legacy Repositories (Optional):** Do **not** build or maintain an external file index for legacy code. Instead, run a single one-time pass to mark legacy files (or treat all unmarked files outside `aquila-slices/` and `aquila-libraries/` as pre-Aquila legacy), list legacy folders under `Legacy Folders` in `aquila-rules.md`, and grow new features inside Aquila boxes (Strangler-Fig style) without importing internal legacy files.

---

## Step 1 — Create Directory Structure

In the target repository root (`<repo>`), create the Aquila folders, the 4-state development queue, and the CTO mailbox:

```bash
mkdir -p aquila-slices \
  aquila-libraries \
  agentic-development/development-queue/queue \
  agentic-development/development-queue/in-progress \
  agentic-development/development-queue/completed \
  agentic-development/development-queue/human-in-the-loop \
  agentic-development/cto-mailbox/inbox \
  agentic-development/cto-mailbox/outbox \
  agentic-development/cto-mailbox/archive
```

*(Copy `protocol/templates/cto-mailbox/` from `aquila-first` into `<repo>/agentic-development/cto-mailbox/` or add `.gitkeep` files inside empty directories so Git tracks them on a fresh repo.)*

**Optional (recommended for Product Purposes & Use Cases):** Copy `protocol/templates/aquila-purposes-template.md` from `aquila-first` to `<repo>/aquila-purposes.md` to declare nestable, outcome-focused product purposes and progressive cross-slice `use_cases` (with optional `actor` and `acceptance` criteria).

---

## Step 2 — Install Rules, Agent Instructions & Skills

From `aquila-first/protocol/`, install the Aquila contract and the three portable skills into `<repo>`:

1. **Install `aquila-rules.md`:**
   - Copy `protocol/aquila-rules-repo-lite.md` → `<repo>/aquila-rules.md`.
   - Fill out **`## 1. Project Stack Adapter`** in `<repo>/aquila-rules.md`:
     - **Stack & DB:** framework, language, and database (e.g., `Next.js App Router TypeScript monolith; PostgreSQL`).
     - **Worktrees:** absolute path to `<repo>` (`dev` branch) and `<repo-cteo>` (isolated CTEO worktree from Step 3).
     - **Host Glue Layer:** host routing/entry directory outside Aquila boxes (e.g., `app/`).
     - **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts`.
     - **Purposes & Use Cases Catalog:** `aquila-purposes.md` (nestable outcome-focused YAML tree with optional `use_cases:`; or omit on Day 1 to derive flat purposes from capability frontmatter).
     - **Queues & Mailbox:** `agentic-development/development-queue/{queue,in-progress,completed,human-in-the-loop}/` and `agentic-development/cto-mailbox/{inbox,outbox,archive}/`.
     - **Migrations & Tests:** migration command + targeted test command (e.g., `npx jest <target_folder>`).
     - **Legacy Folders:** `none` for greenfield (or list legacy paths for existing repos).
2. **Add the Agent Instructions Snippet:**
   - Append the markdown block from `protocol/AGENTS-snippet.md` to `<repo>/AGENTS.md` (and `<repo>/CLAUDE.md` if using Claude Code).
3. **Copy the Aquila Skills (`aquila-read`, `aquila-cto`, `aquila-cteo`):**
   - Copy `protocol/skills/aquila-read/` → `<repo>/.agent/skills/aquila-read/`.
   - Copy `protocol/skills/aquila-cto/` → `<repo>/.agent/skills/aquila-cto/`.
   - Copy `protocol/skills/aquila-cteo/` → `<repo>/.agent/skills/aquila-cteo/`.
4. **Commit on `dev`:**
   - Ensure the `dev` branch exists (`git checkout -b dev` if new), then commit the directories, `aquila-rules.md`, `AGENTS.md`/`CLAUDE.md`, `.agent/skills/`, and optional `aquila-purposes.md`.

---

## Step 3 — Create the Isolated `<repo-cteo>` Git Worktree

The CTO works interactively on `dev` in `<repo>`. The background CTEO executes all feature branches, code generation, tests, and migrations inside a separate sibling worktree (`<repo-cteo>`) so your main working tree is never disturbed.

Run once:

```bash
git -C <repo> worktree add --detach <repo-cteo> dev
```

Inside `<repo-cteo>`, set up local dependencies and development environment files (e.g., install or symlink `node_modules` and copy/link dev `.env` files) so builds, migrations, and tests run cleanly in isolation.

---

## Step 4 — Run `aquila-cteo` in the Background (Required) & Optional Async CTO Loop

Configure **`aquila-cteo`** as a recurring background job (every **5–10 minutes**) so it continuously polls `agentic-development/development-queue/queue/` for work orders queued by the CTO:

- **Option A — Agent Scheduler / Automation (Recommended):** Create a recurring schedule in your coding agent (e.g., `/schedule` or `/automation` with `*/10 * * * *`).
- **Option B — OS Cron / Task Scheduler:** Schedule your CLI coding agent on a 5–10 minute interval against `<repo>`.

Use this exact prompt for the background CTEO job:

```text
Run the aquila-cteo skill (.agent/skills/aquila-cteo/SKILL.md) for <repo>.
Check agentic-development/development-queue/queue/ for the oldest runnable work order and process at most one item per tick inside <repo-cteo>.
```

On each tick, `aquila-cteo` enforces a single-worker lock (`in-progress/`), creates `-plan.md` slice locks on `dev`, runs `library-agent` / `slice-agent` builds and tests in `<repo-cteo>`, and routes finished work to `completed/` (fast-forwarding `dev`) or `human-in-the-loop/` when human approval or intervention is required.

*(Optional — Async CTO Mailbox Loop)* If you connect external extensions (black-box Persona testers verifying Use Case `acceptance` bullets, architectural checks, or async human bridges) dropping messages into `agentic-development/cto-mailbox/inbox/`, you can also schedule `aquila-cto` in async loop mode to process at most one `cto-mailbox/inbox/` message per tick with `turn >= max_turns` HITL circuit-breaker protection.

---

## Step 5 — Generate & View the Interactive Aquila Command Center (`aquila-map.html`)

Generate a self-contained, offline-ready HTML dashboard (or launch the live dev server / linter) from your repository's Aquila contracts using `packages/aquila-command-center/`:

```bash
# One-time install inside aquila-command-center:
npm --prefix <path/to/aquila-first>/packages/aquila-command-center install

# Generate offline single-file aquila-map.html:
node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs <path/to/repo> --out <path/to/aquila-map.html>

# Or run the live dev server (--dev) / zero-dependency governance linter (--lint):
node <path/to/aquila-first>/packages/aquila-command-center/bin/aquila-command-center.mjs <path/to/repo> --lint
```

Open `aquila-map.html` directly in any browser (`file://`, no local server required) to explore:
- **CTO Topology Dashboard:** Automatic architectural-tier SVG DAG of Host Glue, Vertical Slices, and Horizontal Libraries with animated dependency edges, search/filter, Dark/Light theme, and contract/capability/DB inspector.
- **Purposes, Use Cases & Execution Queue Views:** Three-altitude product exploration (`Purposes -> Use Cases -> Capabilities -> Slices`) with Actor filters, Acceptance Criteria checklists, recursive rollups, and `CTO → CTEO` execution queue explorer.
- **Governance & DB Atlas + Plugins:** Live Aquila `0.6.20261226` governance linter diagnostics (including unified `own_capabilities` enforcement across Purposes with `children` or `use_cases`), isolated `<5-char>_` DB ownership atlas, and optional `AquilaDiagramPlugin` tabs.

---

## Upgrading from `0.5` to `0.6` (`0.5.*` → `0.6.20261226`)

Aquila `0.6.20261226` is **100% backwards-compatible** with existing `0.5` (and `0.4`) repositories—existing bare leaf Purposes (`0` `use_cases`) automatically keep `own_capabilities: true` so every `purposes: [<slug>]` link on existing capabilities continues to pass `--lint` with zero edits:

1. **Refresh `aquila-read`, `aquila-cto` & `aquila-cteo` skills:** Copy `protocol/skills/{aquila-read,aquila-cto,aquila-cteo}/` into `<repo>/.agent/skills/`.
2. **Update version & instructions:** Bump `<repo>/aquila-rules.md` and `<repo>/AGENTS.md` (or `CLAUDE.md`) using `protocol/aquila-rules-repo-lite.md` (preserving your `## 1. Project Stack Adapter` values) and `protocol/AGENTS-snippet.md`, then commit on `dev`.
3. **Adopt `use_cases:` progressively (when ready):** Whenever a Purpose outgrows a flat capability bucket, add `use_cases:` (`id`, `title`, `summary`, optional `actor`, optional `acceptance`) under that Purpose in `aquila-purposes.md` and remap its capabilities from `purposes:` to `use_cases:` in the same CTEO work order.
4. **Verify:** Run `node .agent/skills/aquila-read/scripts/read-context.mjs`, check `--lint`, and regenerate `aquila-map.html` via `packages/aquila-command-center/`.

---

## Verification Checklist

- [ ] `aquila-slices/`, `aquila-libraries/`, all 4 `agentic-development/development-queue/` subfolders, and all 3 `agentic-development/cto-mailbox/` subfolders exist on `dev`.
- [ ] `<repo>/aquila-rules.md` exists with `## 1. Project Stack Adapter` filled out.
- [ ] `AGENTS.md` (and `CLAUDE.md` if applicable) includes the Aquila `0.6.20261226` snippet, and `.agent/skills/{aquila-read,aquila-cto,aquila-cteo}/` are installed.
- [ ] `node .agent/skills/aquila-read/scripts/read-context.mjs` runs cleanly against `<repo>`.
- [ ] `<repo-cteo>` git worktree is created and can run tests/migrations.
- [ ] Background schedule for `aquila-cteo` is active and polling `agentic-development/development-queue/queue/`.
- [ ] `aquila-map.html` generates cleanly via `aquila-command-center.mjs` and opens in the browser.
