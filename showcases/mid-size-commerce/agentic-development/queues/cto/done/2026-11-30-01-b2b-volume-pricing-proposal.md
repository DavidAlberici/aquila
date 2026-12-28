---
id: "2026-11-30-01-b2b-volume-pricing-proposal"
from: "product"
to: "cto"
type: "proposal"
thread_id: "2026-11-30-b2b-volume-pricing"
turn: 1
max_turns: 3
related_purposes: ["apply-promotions"]
related_use_cases: ["redeem-coupon-and-tier-discounts"]
created_at: "2026-11-30T14:10:00Z"
---

# Proposal: Tiered B2B Volume Discounts

## Message
Wholesale buyers expect automatic quantity discounts (10+ units → 12% off, 50+ units → 20% off) and want to see how close they are to the next tier while shopping. Extends **Redeem Coupons & Loyalty Discounts** with a new acceptance bullet: "Basket shows progress toward the next volume tier and applies the tier discount automatically."

## Resolution
- 2026-12-01: Queued work order `2026-12-01-02-b2b-volume-discounts` (turn 2); escalated the coupon-stacking business rule to `queues/human/pending/2026-12-01-05-b2b-tier-stacking-decision` (audience: product).
