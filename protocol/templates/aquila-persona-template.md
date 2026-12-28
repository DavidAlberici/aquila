---
persona: <persona-slug>                # required; kebab-case, matches filename aquila-personas/<persona-slug>.md
title: "<Human-Readable Persona Name / Role>"   # required; e.g. "First-Time Retail Buyer"
# actor: <actor>                       # optional; must be listed in aquila-purposes.md top-level `actors` when declared
summary: "<Up to 300 chars describing who this persona is and what outcome they expect from the product.>"
# focus_use_cases:                     # optional; Use Case slugs from aquila-purposes.md this persona verifies.
#   - <use-case-slug>                  # When omitted: every Use Case matching `actor` (or ALL Use Cases if `actor` is omitted).
---

# Persona: <Human-Readable Persona Name / Role>

## Profile & Goals
<!-- Who this person is, their context, expectations, device/accessibility needs, vocabulary, and what "success" looks like for them.
     Strictly outcome / behavior / UX focused: NEVER mention slice names, database tables, prefixes, frameworks, or internal code. -->

## Verification Heuristics & Edge Cases
<!-- How a black-box verifier (e.g. the Aquila Flow `aquila-persona` skill, or a human QA) should exercise this persona's Use Case `acceptance` bullets
     against the live app: realistic inputs, impatient/erroneous behavior, edge cases, and UX friction that should be reported as a bug. -->
