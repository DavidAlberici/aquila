---
slice: order_checkout
summary: "Root checkout orchestrator owning immutable order headers/lines and coordinating cart, promotions, stock reservation, payments, and shipping."
parent: null
children: [cart_sessions, promo_pricing]
calls:
  - slice: cart_sessions
    symbols: [getActiveCart, clearCartAfterCheckout]
  - slice: promo_pricing
    symbols: [evaluateCartPromotions]
  - slice: identity_access
    symbols: [verifyRequestPrincipal]
  - slice: product_catalog
    symbols: [getProductSnapshot, reserveOrderItems]
  - slice: billing_payments
    symbols: [authorizePaymentIntent]
  - slice: shipping_fulfillment
    symbols: [quoteShippingRates, enqueueShipmentOrder]
  - slice: customer_notifications
    symbols: [sendTransactionalEmail]
libraries: [postgres_client, money_math, ui_primitives, observability_kit]
db_prefix: order_
policy:
  preset: migration-gated
  instructions:
    - "Order totals and line-item snapshots are immutable once status transitions to 'confirmed'."
---

# Aquila Slice: `order_checkout`

## Domain & Intent
Acts as the transactional saga coordinator for NovaCart checkout. Persists immutable order snapshots (`order_headers`, `order_line_items`) and delegates basket state to `cart_sessions` and discount math to `promo_pricing`.

## Capabilities
- **Orchestrate Checkout UI** (`capabilities/orchestrate_checkout_ui.md`) — Multi-step checkout experience and order confirmation screens.
- **Submit Atomic Order** (`capabilities/submit_atomic_order.md`) — Idempotent order creation saga coordinating inventory, payments, shipping, and confirmation email.
- *(Delegated to child slice `cart_sessions`)* — Guest and authenticated persistent shopping carts.
- *(Delegated to child slice `promo_pricing`)* — Coupon validation and tiered promotion engine.

## Database
### `order_headers`
- `id` (uuid): Primary key
- `order_number` (text): Unique human-friendly order number (e.g. `NC-2026-004912`)
- `customer_id` (uuid): Logical reference to `identity_access` user
- `status` (text): `pending_payment` | `confirmed` | `cancelled` | `refunded`
- `subtotal_minor` (integer): Pre-discount subtotal in minor units
- `discount_minor` (integer): Total promo discount in minor units
- `shipping_minor` (integer): Selected carrier rate in minor units
- `tax_minor` (integer): Calculated VAT/sales tax in minor units
- `grand_total_minor` (integer): Final charged amount in minor units
- `currency` (char(3)): ISO-4217 currency code
- `idempotency_key` (text): Unique client-supplied checkout submission key
- `created_at` (timestamptz): Order creation timestamp

### `order_line_items`
- `id` (uuid): Primary key
- `order_id` (uuid): References `order_headers.id`
- `sku` (text): Purchased SKU
- `title_snapshot` (text): Product title frozen at purchase time
- `quantity` (integer): Units ordered
- `unit_price_minor` (integer): Unit price frozen at purchase time

## Non-Functional Requirements
- **Idempotency:** Duplicate POSTs with the same `idempotency_key` return the original order receipt without double-charging.
- **Observability:** Full OpenTelemetry parent span across inventory reservation, payment authorization, and shipment enqueueing.
