---
capability: submit_atomic_order
title: "Submit Atomic Order Placement Saga"
slice: order_checkout
summary: "Executes the idempotent checkout saga: verifies principal, locks catalog prices and stock, authorizes payment, enqueues shipment, and sends confirmation."
use_cases:
  - complete-verified-checkout
exports: [placeOrder, getOrderById]
calls:
  - slice: identity_access
    symbols: [verifyRequestPrincipal]
  - slice: cart_sessions
    symbols: [getActiveCart, clearCartAfterCheckout]
  - slice: promo_pricing
    symbols: [evaluateCartPromotions]
  - slice: product_catalog
    symbols: [getProductSnapshot, reserveOrderItems]
  - slice: billing_payments
    symbols: [authorizePaymentIntent]
  - slice: shipping_fulfillment
    symbols: [enqueueShipmentOrder]
  - slice: customer_notifications
    symbols: [sendTransactionalEmail]
---

# Capability: Submit Atomic Order Placement Saga

## Flow & Payloads
1. Authenticate caller via `identity_access.verifyRequestPrincipal` and check `order_headers.idempotency_key`.
2. Load `cart_sessions.getActiveCart`, refresh authoritative prices from `product_catalog.getProductSnapshot`, and compute discounts via `promo_pricing.evaluateCartPromotions`.
3. Reserve stock via `product_catalog.reserveOrderItems` and persist `order_headers` + `order_line_items` as `pending_payment`.
4. Authorize funds via `billing_payments.authorizePaymentIntent`. On success, transition to `confirmed`, clear cart (`clearCartAfterCheckout`), enqueue parcel (`shipping_fulfillment.enqueueShipmentOrder`), and dispatch receipt (`customer_notifications.sendTransactionalEmail`).

## Rules & Edge Cases
- If payment authorization fails, transition order to `cancelled` and rely on inventory reservation TTL or explicit release.
- Rejects checkout if the client-displayed grand total differs from server-recomputed total (`PRICE_CHANGED_RECONFIRM`).

## Interface & Host Glue
- `placeOrder(input, authToken)` exposed behind `POST /api/orders`.
- `getOrderById(orderId, authToken)` verifies principal ownership before returning order details.
