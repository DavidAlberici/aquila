# Aquila Setup Guide (`0.2.20261125`)

> **One-Prompt Agent Setup:** Paste this into any coding agent inside your target repository:
>
> ```text
> Set up Aquila in this repo following <url>/SET-UP.md
> ```
>
> *(If you are an AI coding agent executing this file, complete Steps 1–5 in order in the target repository. Infer stack details from the repo where possible, and ask the user only for values that cannot be determined.)*

This guide sets up **Aquila `0.2.20261125`** for **greenfield repositories** with the asynchronous **CTO (planner) → CTEO (background executor)** pipeline and the interactive **CPO / CTO slice map**.

> **Existing / Legacy Repositories (Optional):** Do **not** build or maintain an external file index for legacy code. Instead, run a single one-time pass to mark legacy files (or treat all unmarked files outside `aquila-slices/` and `aquila-libraries/` as pre-Aquila legacy), list legacy folders under `Legacy Folders` in `aquila-rules.md`, and grow new features inside Aquila boxes (Strangler-Fig style) without importing internal legacy files.

---

## Step 1 — Create Directory Structure

In the target repository root (`<repo>`), create the Aquila folders and the 4-state development queue:

```bash
mkdir -p aquila-slices \
  aquila-libraries \
  agentic-development/development-queue/queue \
  agentic-development/development-queue/in-progress \
  agentic-development/development-queue/completed \
  agentic-development/development-queue/human-in-the-loop
```

*(Add `.gitkeep` files inside empty directories if committing them on a fresh greenfield repo.)*

**Optional (recommended for the CPO Screen):** Copy `versions/0.2.20261125/templates/aquila-intentions-template.md` from `aquila-first` to `<repo>/aquila-intentions.md` to declare top-level product intentions.

---

## Step 2 — Install Rules, Agent Instructions & Skills

From `aquila-first/versions/0.2.20261125/`, install the v0.2 contract and skills into `<repo>`:

1. **Install `aquila-rules.md`:**
   - Copy `versions/0.2.20261125/aquila-rules-repo-lite.md` → `<repo>/aquila-rules.md`.
   - Fill out **`## 1. Project Stack Adapter`** in `<repo>/aquila-rules.md`:
     - **Stack & DB:** framework, language, and database (e.g., `Next.js App Router TypeScript monolith; PostgreSQL`).
     - **Worktrees:** absolute path to `<repo>` (`dev` branch) and `<repo-cteo>` (isolated CTEO worktree from Step 3).
     - **Host Glue Layer:** host routing/entry directory outside Aquila boxes (e.g., `app/`).
     - **Public Barrels:** `aquila-slices/<slice_name>/index.ts` and `aquila-libraries/<library_name>/index.ts`.
     - **Intentions Catalog:** `aquila-intentions.md` (or omit to derive from capability frontmatter).
     - **Migrations & Tests:** migration command + targeted test command (e.g., `npx jest <target_folder>`).
     - **Legacy Folders:** `none` for greenfield (or list legacy paths for existing repos).
2. **Add the Agent Instructions Snippet:**
   - Append the markdown block from `versions/0.2.20261125/AGENTS-snippet.md` to `<repo>/AGENTS.md` (and `<repo>/CLAUDE.md` if using Claude Code).
3. **Copy the CTO & CTEO Skills:**
   - Copy `versions/0.2.20261125/skills/aquila-cto/` → `<repo>/.agent/skills/aquila-cto/`.
   - Copy `versions/0.2.20261125/skills/aquila-cteo/` → `<repo>/.agent/skills/aquila-cteo/`.
4. **Commit on `dev`:**
   - Ensure the `dev` branch exists (`git checkout -b dev` if new), then commit the directories, `aquila-rules.md`, `AGENTS.md`/`CLAUDE.md`, `.agent/skills/`, and optional `aquila-intentions.md`.

---

## Step 3 — Create the Isolated `<repo-cteo>` Git Worktree

The CTO works interactively on `dev` in `<repo>`. The background CTEO executes all feature branches, code generation, tests, and migrations inside a separate sibling worktree (`<repo-cteo>`) so your main working tree is never disturbed.

Run once:

```bash
git -C <repo> worktree add --detach <repo-cteo> dev
```

Inside `<repo-cteo>`, set up local dependencies and development environment files (e.g., install or symlink `node_modules` and copy/link dev `.env` files) so builds, migrations, and tests run cleanly in isolation.

---

## Step 4 — Run `aquila-cteo` in the Background (Required)

Configure **`aquila-cteo`** as a recurring background job (every **5–10 minutes**) so it continuously polls `agentic-development/development-queue/queue/` for work orders queued by the CTO:

- **Option A — Agent Scheduler / Automation (Recommended):** Create a recurring schedule in your coding agent (e.g., `/schedule` or `/automation` with `*/10 * * * *`).
- **Option B — OS Cron / Task Scheduler:** Schedule your CLI coding agent on a 5–10 minute interval against `<repo>`.

Use this exact prompt for the background job:

```text
Run the aquila-cteo skill (.agent/skills/aquila-cteo/SKILL.md) for <repo>.
Check agentic-development/development-queue/queue/ for the oldest runnable work order and process at most one item per tick inside <repo-cteo>.
```

On each tick, `aquila-cteo` enforces a single-worker lock (`in-progress/`), creates `-plan.md` slice locks on `dev`, runs `library-agent` / `slice-agent` builds and tests in `<repo-cteo>`, and routes finished work to `completed/` (fast-forwarding `dev`) or `human-in-the-loop/` when human approval or intervention is required.

---

## Step 5 — Generate & View the Interactive CPO / CTO Slice Map (`aquila-map.html`)

Generate a self-contained, offline-ready HTML visualizer from your repository's Aquila contracts using the zero-dependency Node.js scanner in `aquila-first` (requires Node.js, no `npm install`):

```bash
node <path/to/aquila-first>/agentic-development/temporal/visualizer-poc/scan.mjs <path/to/repo> --out <path/to/aquila-map.html>
```

*(You can pass either the repo root or its `aquila-slices/` directory. If `--out` is omitted, it writes `aquila-map.html` inside `visualizer-poc/`.)*

Open `aquila-map.html` directly in any browser (`file://`, no local server required) to explore:
- **CPO Screen (Intentions):** Black-box product intentions, enabling slices & capabilities, and cross-slice collaboration.
- **CTO Screen — Slice Map:** Miro-lite pan/zoom/drag canvas starting at root slices, parent/child/sibling arrows with imported symbols, **Zoom In**, **See Internals**, and **Tech Specs**.
- **CTO Screen — Internals, Tech Specs & Governance:** Capabilities, child slices, per-slice `policy`, DB tables/columns (`<5-char>_`), Non-Functional Requirements, Aquila Libraries drawer, Quick Search (`Ctrl+K`), and the v0.2 Architecture Governance Linter.

---

## Verification Checklist

- [ ] `aquila-slices/`, `aquila-libraries/`, and all 4 `agentic-development/development-queue/` subfolders exist on `dev`.
- [ ] `<repo>/aquila-rules.md` exists with `## 1. Project Stack Adapter` filled out.
- [ ] `AGENTS.md` (and `CLAUDE.md` if applicable) includes the Aquila `0.2.20261125` snippet, and `.agent/skills/{aquila-cto,aquila-cteo}/SKILL.md` are installed.
- [ ] `<repo-cteo>` git worktree is created and can run tests/migrations.
- [ ] Background schedule for `aquila-cteo` is active and polling `agentic-development/development-queue/queue/`.
- [ ] `aquila-map.html` generates cleanly via `scan.mjs` and opens in the browser.
