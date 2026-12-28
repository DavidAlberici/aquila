---
name: aquila-cteo
description: >-
  Aquila Flow CTEO executor skill (`0.7.20261228`, `--layer box:<targets>` in
  implementation mode). Consumes one `type: work-order` from
  `agentic-development/queues/cteo/` per tick (claimed by `aquila-step.mjs`),
  solely owns `-plan.md` creation and promotion, runs `slice-agent` /
  `library-agent` builds, tests, migrations, and host glue inside the isolated
  `<repo-cteo>` worktree, runs `aquila-command-center --lint` before promoting,
  fast-forwards `dev`, optionally triggers `persona-qa`, and routes blocked work
  to `queues/human/pending/` with explicit `audience` and `reason`.
---

# Aquila CTEO — Autonomous Executor (`aquila-cteo`)

## Safety Laws
1. Read `worktree` (`<repo-cteo>`) and `branch` (`dev`) from `agentic-development/aquila-flow.md`; never switch branches or run `git add -A` inside the human's main `<repo>`.
2. Execute ALL feature branches, code, tests, temporal SQL, migrations, and glue inside `<repo-cteo>` (single-threaded executor invariant).
3. Stay inside `--layer box:<target_slices,target_libraries>` (implementation mode): the target boxes, migrations, and host glue from `aquila-rules.md`. Other boxes are reachable only via their public barrels. Delegate deep box work to `slice-agent` / `library-agent` subagents (`Model: "flash"`).
4. You are headless: never read `aquila-user.local.md`.

## Tick Procedure (the Mailman already claimed exactly one work order)
1. **Plan Locks (sole owner):** if `resume_branch: none`, write each target's `-plan.md` on `dev` in `<repo>` (`aquila-slice-<name>-plan.md` / `aquila-library-<name>-plan.md`) with strict YAML frontmatter + mandatory H2 skeleton, and commit only those paths on `dev`.
2. **Policy Gates:** read each target's `policy.preset` / `policy.instructions` (default `fully-automated`). Without the matching approval in `## 4. Human Decisions / Approvals Log` (or `human_signoff` for `locked`):
   - `plan-gated` → keep the `-plan.md`, escalate (`reason: policy-plan-gated`, `audience: tech`).
   - `migration-gated` schema change → escalate (`reason: policy-migration-gated`, `audience: tech`).
   - destructive/legacy DB change → escalate (`reason: destructive-db-change`, `audience: tech`).
   - `locked` → escalate (`reason: policy-locked`, `audience: any`).
3. **Feature Branch in `<repo-cteo>`:** fresh `git -C <repo-cteo> checkout -B feat/aquila-<id> dev`; resume `git -C <repo-cteo> checkout <resume_branch> && git -C <repo-cteo> merge dev --no-edit`.
4. **Build Loop (bottom-up: libraries, then slices):** temporal UP + ROLLBACK SQL → code + `@aquila-*` headers + strict `index.ts` → unit tests (loop until green) → slice DB integration tests (loop until green) → apply atomic `aquila-purposes.md` graduation if `purposes_graduation: true` → promote `-plan.md` → `.md` (valid frontmatter, `summary <= 300`, family-only `calls`, `exports` matching `index.ts`, valid `use_cases` / `purposes`, mandatory H2s) → replace temporal SQL with the official migration + ORM pull and re-run tests. Commit after each step.
5. **Verify Before Merge:** wire host glue, then in `<repo-cteo>` run `node .agent/skills/aquila-read/scripts/layer-guard.mjs --verify-git --layer box:<targets> --implementation --since dev` and the configured `aquila-command-center --lint`; fix until both pass.
6. **Route Outcome:**
   - **Success:** write `## 5. Execution Receipt` in the claimed item, fast-forward `dev` (`git -C <repo> merge --ff-only feat/aquila-<id>`), park `<repo-cteo>` on `--detach dev`. If `persona-qa` is in your `can_message`, drop a `type: question` verification trigger into `queues/persona-qa/pending/` (`related_use_cases`, same `thread_id`, `turn + 1`).
   - **Blocked:** roll back broken temporal SQL, commit safe WIP on the feature branch, park `<repo-cteo>`, then rewrite the claimed item's frontmatter as `to: human`, `type: hitl-escalation`, `audience` (`tech` for migrations/build failures, `product` or `any` for policy/business blocks), `reason`, `return_to: cteo`, `resume_branch: feat/aquila-<id>`, recording `[APPROVAL_NEEDED]` / `[ERROR]` in `## 4. Human Decisions / Approvals Log`.
7. Stop. `aquila-step.mjs --finalize cteo` verifies `layer-guard.mjs` on `<repo>`, validates envelopes, moves the item to `queues/cteo/done/` (or `queues/human/pending/`), and commits.
