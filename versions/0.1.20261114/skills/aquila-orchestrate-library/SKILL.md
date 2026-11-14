---
name: aquila-orchestrate-library
description: >-
  Reusable Aquila Orchestrator skill for creating or updating horizontal
  libraries in aquila-libraries/<library_name>/ following aquila-rules.md
  (0.1.20261114). Enforces zero slice dependencies, respects per-library Agent
  Policy, and delegates implementation to a dedicated library-agent.
---

# Aquila Library Orchestrator (`aquila-orchestrate-library`)

## Overview
Orchestrates creation or modification of horizontal utilities in `aquila-libraries/<library_name>/` under `aquila-rules.md` (`0.1.20261114`):
- Zero vertical business logic and zero slice dependencies.
- Cross-library dependencies forbidden unless explicitly instructed by a human.
- Respects `## Agent Policy` (`fully-automated` default, `plan-gated`, `locked`, plus custom instructions).
- Enforces the Orchestrator Blindfold (all internal library code & tests written by `library-agent` on `Model: "flash"`).

## Workflow

1. **Check Active `-plan.md` Lock, Policy & Dependencies:**
   - Check `aquila-libraries/<library_name>/` on `dev` for any existing `*-plan.md` file. If one already exists, the library has an in-flight change in progress—**BLOCK** concurrent changes until the active `-plan.md` is promoted and merged to `dev`.
   - Read `aquila-rules.md` (`## 0. Project Stack Adapter`) and, if updating an existing library, `aquila-libraries/<library_name>/aquila-library-<library_name>.md`.
   - If `locked` without explicit user unlock, or if introducing another `aquila-library` dependency without human approval, **STOP** and ask the user.
2. **Draft Plan on `dev`:**
   - Checkout `dev` (clean working tree) and write/update `aquila-libraries/<library_name>/aquila-library-<library_name>-plan.md` documenting scope, `Agent Policy`, and exact usage examples.
   - Commit `-plan.md` on `dev`.
   - If `plan-gated` (or custom rule requires sign-off), pause for human approval; if `fully-automated`, proceed directly.
3. **Delegate to `library-agent` on Feature Branch:**
   - Checkout `feat/aquila-lib-<library-kebab>` off `dev`.
   - Invoke `library-agent` (`Model: "flash"`):
     1. Read `aquila-library-<library_name>-plan.md` and `Agent Policy`.
     2. Implement library code with `@aquila-file aquila-library-<library_name>.md` header and clean `index.ts` exports -> commit.
     3. Write & pass unit tests -> commit.
     4. Promote `aquila-library-<library_name>-plan.md` -> `aquila-library-<library_name>.md` -> commit.
     5. Return structured report (`COMPLETED` | `AWAITING_HUMAN_APPROVAL` | `BLOCKED`, commits, test output, exported signatures).
4. **Merge to `dev`:**
   - Read only `aquila-library-<library_name>.md` and `index.ts`, then merge the feature branch into `dev`.
