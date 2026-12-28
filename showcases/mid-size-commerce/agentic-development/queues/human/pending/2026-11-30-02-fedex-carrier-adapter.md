---
id: "2026-11-30-02-fedex-carrier-adapter"
from: "cto"
to: "human"
type: "hitl-escalation"
thread_id: "2026-11-30-fedex-carrier-adapter"
turn: 1
max_turns: 3
related_purposes: ["dispatch-shipments"]
related_use_cases: []
created_at: "2026-11-30T09:00:00Z"
target_slices: ["shipping_fulfillment"]
target_libraries: []
depends_on: []
resume_branch: "cteo/2026-11-30-02-fedex-carrier-adapter"
audience: "tech"
reason: "policy-plan-gated"
return_to: "cteo"
---

# Work Order: FedEx Priority Carrier Adapter & Split Shipments

## 1. Objective & Context
Integrate FedEx Priority Express quoting and multi-parcel split shipments into `shipping_fulfillment` to improve EU-to-US delivery SLAs under `dispatch-shipments`.

## 2. Target Slice / Library Specifications
- Paused because `shipping_fulfillment` enforces `policy.preset: plan-gated`.
- CTEO drafted `aquila-slices/shipping_fulfillment/aquila-slice-shipping_fulfillment-plan.md` locking the slice until human review.

## 4. Human Decisions / Approvals Log
- `2026-11-30: [APPROVAL_NEEDED] Review FedEx API credential vault mapping and split-parcel table schema in aquila-slice-shipping_fulfillment-plan.md.`

## 5. Execution Receipt (Filled by CTEO)
- Escalated to `queues/human/pending/` awaiting plan approval.
