---
id: "2026-12-01-02-b2b-volume-discounts"
from: "cto"
to: "cteo"
type: "work-order"
thread_id: "2026-11-30-b2b-volume-pricing"
turn: 2
max_turns: 3
related_purposes: ["apply-promotions"]
related_use_cases: []
created_at: "2026-12-01T09:00:00Z"
target_slices: ["promo_pricing", "cart_sessions"]
target_libraries: ["money_math"]
depends_on: []
resume_branch: "none"
---

# Work Order: Tiered B2B Volume Discount Rules

## 1. Objective & Context
Support quantity-tier volume discounts (e.g., Buy 10+ get 12% off, Buy 50+ get 20% off) in `promo_pricing` and display next-tier upsell progress in `cart_sessions.MiniCartDrawer` to boost `apply-promotions` conversion.

## 4. Human Decisions / Approvals Log
- `2026-12-01: Queued with user via aquila-cto.`

## 5. Execution Receipt (Filled by CTEO)
- Pending in `queues/cteo/pending/`.
