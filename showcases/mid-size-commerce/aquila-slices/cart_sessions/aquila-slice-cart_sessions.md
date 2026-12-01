---
slice: cart_sessions
summary: "Child slice of order_checkout managing guest and authenticated shopping baskets, line-item mutations, and the slide-over mini-cart drawer."
parent: order_checkout
children: []
calls:
  - slice: promo_pricing
    symbols: [previewCouponCode]
libraries: [postgres_client, money_math, ui_primitives]
db_prefix: carts_
policy:
  preset: fully-automated
  instructions:
    - "Guest carts expire automatically after 14 days of inactivity."
---

# Aquila Slice: `cart_sessions`

## Domain & Intent
Persists shopper basket state (`carts_baskets`, `carts_items`) for both anonymous cookie sessions and authenticated users, seamlessly merging guest baskets on sign-in.

## Capabilities
- **Manage Shopping Cart** (`capabilities/manage_shopping_cart.md`) — CRUD operations for cart items, coupon previewing, and `MiniCartDrawer` UI.

## Database
### `carts_baskets`
- `id` (uuid): Primary key
- `user_id` (uuid): Nullable authenticated owner ID
- `guest_token` (text): Nullable anonymous session token
- `coupon_code` (text): Optional applied promo code
- `updated_at` (timestamptz): Last activity timestamp

### `carts_items`
- `id` (uuid): Primary key
- `basket_id` (uuid): References `carts_baskets.id`
- `sku` (text): Added product SKU
- `quantity` (integer): Requested quantity (`1..99`)

## Non-Functional Requirements
- Cart mutation endpoints must respond in `< 50ms` p95.
