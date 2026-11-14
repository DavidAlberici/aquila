# Drop-In `AGENTS.md` / `CLAUDE.md` Snippet for Aquila Repositories

Paste and adapt the block below into the root `AGENTS.md` (or `CLAUDE.md`) of any repository—brand new or legacy—to enforce Aquila boundaries and per-slice AI delegation.

---

```markdown
## Aquila Architecture Enforcement

This repository uses the **Aquila Architecture** (`aquila-rules.md`) for modular, black-box vertical slices (`aquila-slices/`) and libraries (`aquila-libraries/`).

1. **Routing New vs. Legacy Work (Brownfield Repos):**
   - All new features, vertical domains, and shared utilities MUST be built inside `aquila-slices/<slice_name>/` or `aquila-libraries/<library_name>/` strictly following `aquila-rules.md`.
   - Legacy directories (if any exist in this repo) are frozen/legacy patterns—do NOT copy legacy patterns for new features, and never import internal legacy code directly inside an Aquila slice.

2. **Top-Down Intentional Navigation & Orchestrator Blindfold:**
   - As the Main Orchestrator, read Aquila specs top-down (`aquila-slice-<name>.md` -> `capabilities/<slug>.md` -> public `index.ts` interface).
   - NEVER read or edit internal generated implementation code inside `aquila-slices/` or `aquila-libraries/` directly. Always spawn a dedicated `slice-agent` or `library-agent` scoped to that single folder.

3. **Respect Active `-plan.md` Locks & Per-Slice `Agent Policy`:**
   - Before planning or delegating changes to any slice/library, first check if any `*-plan.md` already exists inside its folder on `dev`. If a `-plan.md` exists, that box has in-flight work and is **blocked** from concurrent changes until the active `-plan.md` finishes and merges into `dev`.
   - Inspect `## Agent Policy` in `aquila-slice-<name>.md` (defaults to `fully-automated` if omitted).
   - Strictly enforce `migration-gated`, `plan-gated`, `locked`, and any slice-specific `Custom Instructions`. Whenever a nested `slice-agent` returns `AWAITING_HUMAN_APPROVAL`, pause and ask the user before proceeding.
```
