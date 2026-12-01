---
slice: promo_pricing
summary: "Child slice of order_checkout evaluating coupon codes, percentage/fixed discounts, bundle rules, and redemption usage limits."
parent: order_checkout
children: []
calls: []
libraries: [postgres_client, money_math]
db_prefix: promo_
policy:
  preset: fully-automated
  instructions:
    - "All discount allocations across line items must use money_math.allocateRatio so line discounts sum exactly to order discount."
---

# Aquila Slice: `promo_pricing`

## Domain & Intent
Provides deterministic, pure-math promotion evaluation backed by campaign definitions (`promo_campaigns`) and per-customer redemption counters (`promo_redemptions`).

## Capabilities
- **Calculate Discounts** (`capabilities/calculate_discounts.md`) — Evaluates stackable/exclusive coupons and previews code validity.

## Database
### `promo_campaigns`
- `id` (uuid): Primary key
- `code` (text): Unique case-insensitive coupon code
- `discount_type` (text): `percent` | `fixed_minor` | `free_shipping`
- `discount_value` (integer): Basis points (e.g. `1500` = 15%) or minor units
- `min_subtotal_minor` (integer): Minimum cart subtotal threshold
- `starts_at` (timestamptz): Campaign start time
- `ends_at` (timestamptz): Campaign end time

### `promo_redemptions`
- `id` (uuid): Primary key
- `campaign_id` (uuid): References `promo_campaigns.id`
- `user_id` (uuid): Redeeming customer ID
- `order_id` (uuid): Order that consumed the coupon
- `redeemed_at` (timestamptz): Redemption timestamp

## Non-Functional Requirements
- Promotion evaluation must be deterministic and side-effect free during preview; redemption is recorded only on order confirmation.
