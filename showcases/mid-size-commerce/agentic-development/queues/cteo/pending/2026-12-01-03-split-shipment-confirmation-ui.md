---
id: "2026-12-01-03-split-shipment-confirmation-ui"
from: "cto"
to: "cteo"
type: "work-order"
thread_id: "2026-12-01-split-shipment-confirmation-ui"
turn: 1
max_turns: 3
related_purposes: ["checkout-conversion", "dispatch-shipments"]
related_use_cases: []
created_at: "2026-12-01T09:00:00Z"
target_slices: ["order_checkout", "shipping_fulfillment"]
target_libraries: ["ui_primitives"]
depends_on: ["2026-11-30-02-fedex-carrier-adapter"]
resume_branch: "none"
---

# Work Order: Split-Shipment Delivery ETA on Order Confirmation

## 1. Objective & Context
Display per-parcel carrier ETAs on `OrderConfirmationPage` once multi-parcel split shipments are enabled in `shipping_fulfillment`, advancing `checkout-conversion` and `dispatch-shipments`.

## 4. Human Decisions / Approvals Log
- 2026-12-01: Queued behind `2026-11-30-02-fedex-carrier-adapter` via `depends_on`.

## 5. Execution Receipt (Filled by CTEO)
- Pending in `queues/cteo/pending/` (blocked on `depends_on` + active `shipping_fulfillment` `-plan.md` lock).
