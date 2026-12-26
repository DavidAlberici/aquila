---
name: aquila-cteo
description: >-
  Reusable autonomous Aquila CTEO executor skill (`0.6.20261226`). Invoked on a
  cron schedule to claim one runnable work order from `queue/` into `in-progress/`,
  lock via `-plan.md` on `dev`, run `slice-agent` / `library-agent` builds and
  host glue inside the isolated `<repo-cteo>` git worktree (maintaining valid
  YAML frontmatter, `use_cases` / `purposes` links, unified `own_capabilities`
  invariants, and mandatory H2 skeletons), and route results to `completed/`
  or `human-in-the-loop/`.
---

# Aquila CTEO — Autonomous Queue Executor (`aquila-cteo`)

## Safety Laws
1. Read `<repo>` (main repo on `dev`) and `<repo-cteo>` (isolated git worktree) from `aquila-rules.md` (`## 1. Project Stack Adapter`).
2. Never switch branches or run `git add -A` in `<repo>`; perform all feature branches, code, tests, temporal SQL, migrations, and glue inside `<repo-cteo>`.
3. Enforce the Blindfold: never read/edit internal slice or library code directly; delegate to `slice-agent` / `library-agent` (`Model: "flash"`).

## State Machine (At Most 1 Work Order Per Tick)
1. **Single-Worker Mutex:** If `agentic-development/development-queue/in-progress/` in `<repo>` contains any `.md` file, exit immediately (`"CTEO busy; skipping tick"`).
2. **Pick Oldest Runnable Item:** Scan `queue/*.md` sorted ascending:
   - Skip if `Depends On` is not yet in `completed/`.
   - If `Resume Branch: none`, skip if any target slice/library in `<repo>` already has an active `*-plan.md` lock on `dev`.
   - Pick the first runnable item `<file>.md` (or exit if none).
3. **Claim & Lock on `dev`:**
   - Move `queue/<file>.md` -> `in-progress/<file>.md` in `<repo>`.
   - If `Resume Branch: none`, write target `-plan.md` files on `dev` in `<repo>` using the strict YAML frontmatter + mandatory H2 Markdown skeleton (no prose metadata bullets). Commit only those `.md` paths on `dev`.
   - Read frontmatter `policy.preset` (default `fully-automated` if omitted) and `policy.instructions`. If any target box is `locked` or `plan-gated` without explicit approval in `## 4. Human Decisions / Approvals Log`, route to Step 6B (`[APPROVAL_NEEDED]`).
4. **Checkout Feature Branch in `<repo-cteo>`:**
   - Fresh: `git -C <repo-cteo> checkout -B feat/aquila-<id> dev`
   - Resume: `git -C <repo-cteo> checkout <Resume-Branch>; git -C <repo-cteo> merge dev --no-edit`
5. **Sequential Subagent Execution, Test-Remediation Loop & Glue in `<repo-cteo>`:**
   - If the work order includes an atomic `aquila-purposes.md` update (e.g., graduating an existing Purpose to `use_cases:` alongside remapping capability frontmatter), apply the outcome-only `aquila-purposes.md` update on the feature branch in `<repo-cteo>` so it lands atomically with the promoted capabilities.
   - Run `library-agent`s then `slice-agent`s sequentially bottom-up on `<repo-cteo>`:
      1. Policy & non-breaking DB check (`policy.preset` + `policy.instructions`; any potentially breaking/destructive or legacy DB change halts with `AWAITING_HUMAN_APPROVAL` unless pre-approved).
      2. Temporal UP + ROLLBACK `.sql` (or DB changes) applied to dev DB on feature branch (keeping official migrations untouched while iterating) -> commit.
      3. Code + `@aquila-*` headers + strict `index.ts` -> commit.
      4. Unit tests -> **loop back to code/temporal SQL until 100% green** -> commit.
      5. Slice DB integration tests (mocking external emails/webhooks/APIs) -> **loop back to code until 100% green** -> commit.
      6. Promote `-plan.md` to `.md` — verify valid YAML frontmatter (`summary` <= 300 chars, bare `snake_case` `parent`/`children`/`libraries`, family-only `calls` matching actual imports, `exports` matching `index.ts`, valid capability `use_cases` and/or `purposes` with `>= 1` link and zero direct `purposes` links to any Purpose whose effective `own_capabilities` is `false`, valid `db_prefix`, `policy`) and mandatory H2 headings (`## Domain & Intent`, `## Capabilities`, `## Database`, `## Non-Functional Requirements` on slices; `## Flow & Payloads`, `## Rules & Edge Cases`, `## Interface & Host Glue` on capabilities; `## Purpose`, `## Exposed API & Usage`, `## Non-Functional Requirements` on libraries) -> commit.
      7. Roll back temporal `.sql` in dev DB, delete temporal `.sql`, create & run official migration + ORM pull, and **re-run all slice tests until 100% green** -> commit.
   - Require structured subagent reports; message/re-invoke subagents (`Model: "flash"`) to remediate recoverable test/compile errors, routing to Step 6B (`human-in-the-loop/`) ONLY on `AWAITING_HUMAN_APPROVAL` gates or unresolvable blockers.
   - Wire host `app/` glue in `<repo-cteo>`, verify compile (and Aquila `--lint` if configured), and commit.
6. **Route Outcome:**
   - **6A (`completed/`):** In `<repo-cteo>`, merge `dev`, write brief `## 5. Execution Receipt`, move `in-progress/<file>.md` -> `completed/<file>.md`, commit, fast-forward `dev` in `<repo>` (`git -C <repo> merge --ff-only <branch>`), and park `<repo-cteo>` on `--detach dev`.
   - **6B (`human-in-the-loop/`):** Roll back broken temporal SQL, commit safe WIP on `<branch>`, park `<repo-cteo>` on `--detach dev`, update `-plan.md` status on `dev`, record `Resume Branch` + `[APPROVAL_NEEDED]`/`[ERROR]` in `<file>.md`, move `in-progress/<file>.md` -> `human-in-the-loop/<file>.md` in `<repo>`, and commit those `.md` paths on `dev`.
