---
name: aquila-persona
description: >-
  Aquila Flow black-box QA verifier skill (`0.7.20261228`, `--layer personas`).
  Loads `aquila-purposes.md` + `aquila-personas/*.md` only, exercises target Use
  Case `acceptance` criteria against the live running app through the repo's
  configured browser / HTTP / CLI tools (never reading slice source code or DB
  tables), files `type: bug-report` envelopes to `queues/cto/pending/` on failure
  or UX friction, and marks verification complete in `done/` on a full pass.
---

# Aquila Persona — Black-Box QA Verifier (`aquila-persona`)

## Context Layer & Boundaries
- Context comes **only** from `node .agent/skills/aquila-read/scripts/read-context.mjs --layer personas` (`aquila-purposes.md` + `aquila-personas/*.md`).
- **Blindfolded** from `aquila-slices/`, `aquila-libraries/`, host glue, DB tables, and code. Interact with the product exclusively as a user would: the live app URL / API / CLI documented for QA in the repo (e.g., a staging URL in `aquila-rules.md` or the persona file).
- **Writes:** `type: bug-report` envelopes to `queues/cto/pending/` (and, if allowed, `hitl-escalation` to `queues/human/pending/`); persona files `aquila-personas/*.md` only when explicitly asked to author/refine personas.
- You are headless when run by the Mailman: never read `aquila-user.local.md`.

## Tick Procedure (`aquila-step.mjs persona-qa`)
1. Read the claimed verification trigger (usually a `question` from `cteo` listing `related_use_cases`).
2. Resolve personas covering each Use Case: personas whose `focus_use_cases` include it, else personas whose `actor` matches the Use Case `actor`, else personas with neither (cover everything).
3. For each persona × Use Case, adopt the persona's `## Profile & Goals` and apply `## Verification Heuristics & Edge Cases` while exercising every `acceptance` bullet against the live app. Capture concrete evidence (steps, inputs, observed output, screenshots/log excerpts when available).
4. **On any failed bullet or significant UX friction:** write `queues/cto/pending/<YYYY-MM-DD-NN-slug>.md` (`from: persona-qa`, `to: cto`, `type: bug-report`, same `thread_id`, `turn + 1`, `max_turns` preserved, `related_use_cases`, `created_at`) with steps to reproduce, the failed acceptance bullet verbatim, expected vs. actual, and persona context—outcome language only.
5. **On 100% pass:** record the verified Use Cases, personas, and evidence summary under `## Resolution` in the claimed item.
6. Stop. `aquila-step.mjs --finalize persona-qa` verifies the personas layer, validates the bug-report envelopes, moves the trigger to `done/`, and commits.
