---
id: "2026-12-01-05-b2b-tier-stacking-decision"
from: "cto"
to: "human"
type: "hitl-escalation"
thread_id: "2026-11-30-b2b-volume-pricing"
turn: 3
max_turns: 3
related_purposes: ["apply-promotions"]
related_use_cases: ["redeem-coupon-and-tier-discounts"]
created_at: "2026-12-01T09:20:00Z"
audience: "product"
reason: "needs-clarification"
return_to: "cto"
---

# Decision Needed: Do Volume Tiers Stack With Coupon Codes?

## Message
The volume-tier work order is queued, but the proposal does not say whether a wholesale buyer at the 20% tier may also redeem a 10% coupon. Options:

1. **Best-of:** apply whichever discount is larger (simplest, protects margin).
2. **Stack:** apply tier first, then coupon on the reduced total.
3. **Exclude:** coupons are disabled for baskets that qualify for a tier.

Please pick one (business decision) and record it under `## Resolution`; `cto` will update the Use Case acceptance bullets accordingly.

## Resolution
