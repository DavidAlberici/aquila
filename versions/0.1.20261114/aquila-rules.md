## Aquila Version
0.1.20261114 (Full Framework Reference — Distribute `aquila-rules-repo-lite.md` + `aquila-cto` / `aquila-cteo` Skills into Target Repos)

## 0. Project Stack Adapter (Configure Per Target Repository)
- **Architecture Mode:** `monolith` *(e.g., Next.js App Router, Remix, Django, Rails, FastAPI + SPA)*
- **Main / CTO Repository Path (`dev` branch):** `<path/to/repo>`
- **CTEO Isolated Git Worktree Path:** `<path/to/repo-cteo>` *(created via `git worktree add --detach <repo-cteo> dev`)*
- **Development Queue Root:** `agentic-development/development-queue/` (`queue/`, `in-progress/`, `completed/`, `human-in-the-loop/`)
- **Language & Module Boundary:** `TypeScript` (`index.ts` public barrel per slice/library)
- **Host Glue Layer:** `app/` *(routing, layouts, auth guards, cron triggers — outside Aquila boxes)*
- **Database & Migration Tooling:** `PostgreSQL` (5-letter table prefixes) + `Flyway` + `Drizzle` (`npm run db:pull`)
- **Test Command:** `npx jest <target_folder>`
- **Legacy Directories (Existing Repos Only):** `slices/, pages/` *(never imported internally by Aquila slices)*

---

## 1. Core Philosophy & Distributed Skill Architecture
1. **Intentional Top-Down Hierarchy:** Software is organized into black-box vertical slices (`aquila-slices/<name>/`) and horizontal libraries (`aquila-libraries/<name>/`). Humans and AI read **top-down**:
   `Slice Overview (.md)` -> `Capability Spec (.md)` (or delegated `Child Slice (.md)`) -> `Executable Code`.
2. **Lean Target Repos, Role-Specific Skills:**
   - Rather than loading every git/SQL/branching rule into every conversation, target repositories carry `aquila-rules-repo-lite.md` (~40 lines) and split execution rules across two skills:
     1. **`aquila-cto` (Chief Technical Officer — Interactive Planner):** Collaborates with the human on `dev`, reads `.md` contracts and `development-queue/`, triages `human-in-the-loop/`, and writes self-contained work orders (`YYYY-MM-DD-NN-<slug>.md`) into `queue/`.
     2. **`aquila-cteo` (Chief Technical Execution Officer — Scheduled Executor):** Runs on a recurring cron schedule (e.g., every 10 minutes), claims at most 1 runnable work order into `in-progress/`, locks target boxes via `-plan.md` on `dev`, runs `slice-agent` / `library-agent` builds + glue wiring inside `<repo-cteo>`, and moves finished items to `completed/` or paused/errored items to `human-in-the-loop/`.

---

## 2. File Layout, Slices, Capabilities & Family Boundaries
1. **Flat Disk Layout, Unlimited Logical Nesting:**
   - All slices live flat in `aquila-slices/<slice_name>/`; all libraries live flat in `aquila-libraries/<library_name>/`.
   - Every slice has at most one `Parent` (`null` or `aquila-slice-<parent>.md`) and lists its direct `Children` in Metadata.
2. **Strict Black-Box & Family Scope (No Cousins):**
   - Each slice owns isolated `<5-char>_` DB tables (zero cross-slice SQL joins/FKs or shared internal files) and exports ONLY FE components, FE functions, or BE functions via `index.ts`.
   - Slices may interact via `index.ts` ONLY with their direct **Parent**, direct **Children**, or **Siblings** (same `Parent`), explicitly written in `Allowed Slice Interactions`.
3. **Capabilities (Final Intentional Layer Above Code):**
   - `capabilities/<capability_slug>.md` defines concrete payloads, rules, and `<prefix>_` schemas right above code. Cross-slice calls or child-slice delegations MUST be documented in **both** `aquila-slice-<name>.md` and `capabilities/<capability_slug>.md`.
4. **Traceability:**
   - `date-updated` is inferred from git commit history (code committed before or with `.md` promotion).
   - Generated files start with `@aquila-file`, `@aquila-parent`, and `@aquila-capabilities` header comments.

---

## 3. Per-Slice AI Delegation (`Agent Policy`)
Declared in `## Agent Policy` inside each slice/library `.md` (defaults to **`fully-automated`** when omitted):
1. **`fully-automated` *(Default)*:** Autonomous end-to-end execution by CTEO + subagents (destructive drops or legacy/shared DB edits still require human approval).
2. **`migration-gated`:** Code/UI autonomous; DB schema migrations or breaking `index.ts` changes pause in `human-in-the-loop/` (`[APPROVAL_NEEDED]`) unless pre-approved in the work order's `Human Decisions / Approvals Log`.
3. **`plan-gated`:** CTEO drafts `-plan.md` on `dev` and moves the work order to `human-in-the-loop/` (`[APPROVAL_NEEDED]`) until approved.
4. **`locked`:** Protected box; requires explicit human unlock decision in the work order before CTEO touches it.
5. **`Custom Instructions`:** Freeform plain-English rules per slice enforced alongside the preset.

---

## 4. Asynchronous Handoff Queue & Concurrency Guarantees
1. **Four Queue Folders (`agentic-development/development-queue/`):**
   - `queue/` -> `in-progress/` -> (`completed/` | `human-in-the-loop/`).
2. **Three-Layer Concurrency & Dependency Protection:**
   - **Single Active CTEO Worker (`in-progress/` Mutex):** If `in-progress/` is non-empty, scheduled CTEO ticks exit immediately, preventing concurrent Flyway/ORM/DB races.
   - **Worktree Isolation (`<repo-cteo>`):** CTEO checks out feature branches and runs tests/migrations exclusively inside `<repo-cteo>`, never switching branches inside the human's main `<repo>` IDE workspace.
   - **Active `-plan.md` Slice Lock:** When an item pauses in `human-in-the-loop/`, its `*-plan.md` stays on `dev`, automatically blocking subsequent queued items touching that same slice while letting unrelated queued items proceed. Optional `Depends On` handles cross-slice ordering.
