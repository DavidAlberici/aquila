---
id: "2026-12-01-04-customs-eu-ics2"
from: "cto"
to: "cteo"
type: "work-order"
thread_id: "2026-12-01-customs-eu-ics2"
turn: 1
max_turns: 3
related_purposes: ["generate-customs-docs"]
related_use_cases: []
created_at: "2026-12-01T09:00:00Z"
target_slices: ["customs_manifests", "supply_orchestrator"]
target_libraries: ["pdf_renderer"]
depends_on: ["2026-11-30-01-ocean-freight-routing"]
resume_branch: "none"
---

# Work Order: EU ICS2 Pre-Arrival Customs Manifests

## 1. Objective & Context
Extend commercial manifests with HS-6 codes required for EU ICS2 filing.

## 5. Execution Receipt (Filled by CTEO)
- Status: `pending` in `queues/cteo/pending/`.
