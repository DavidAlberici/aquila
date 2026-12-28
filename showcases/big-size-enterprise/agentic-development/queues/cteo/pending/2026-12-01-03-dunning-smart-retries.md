---
id: "2026-12-01-03-dunning-smart-retries"
from: "cto"
to: "cteo"
type: "work-order"
thread_id: "2026-12-01-dunning-smart-retries"
turn: 1
max_turns: 3
related_purposes: ["automate-dunning"]
related_use_cases: []
created_at: "2026-12-01T09:00:00Z"
target_slices: ["dunning_recovery", "billing_engine"]
target_libraries: ["decimal_math"]
depends_on: []
resume_branch: "none"
human_signoff: ["billing_engine"]
---

# Work Order: Smart Card-Network Dunning Retry Schedule

## 1. Objective & Context
Schedule automatic payment retries based on issuer decline codes.

## 4. Human Decisions / Approvals Log
- 2026-12-01: [UNLOCK] Head of Billing signed off autonomous changes to locked box(es) `billing_engine` (`human_signoff`).

## 5. Execution Receipt (Filled by CTEO)
- Status: `pending` in `queues/cteo/pending/`.
