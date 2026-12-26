---
capability: orchestrate_checkout_ui
title: "Checkout Flow & Order Confirmation UI"
slice: order_checkout
summary: "Renders the single-page checkout flow with live shipping rate selection, promo code entry, and post-purchase order confirmation."
use_cases:
  - complete-verified-checkout
exports: [CheckoutPage, OrderConfirmationPage]
calls:
  - slice: cart_sessions
    symbols: [getActiveCart]
  - slice: promo_pricing
    symbols: [evaluateCartPromotions]
  - slice: shipping_fulfillment
    symbols: [quoteShippingRates]
---

# Capability: Checkout Flow & Order Confirmation UI

## Flow & Payloads
1. `CheckoutPage` loads the active cart via `cart_sessions.getActiveCart`, evaluates active coupons via `promo_pricing.evaluateCartPromotions`, and fetches carrier options via `shipping_fulfillment.quoteShippingRates`.
2. Displays itemized subtotal, discount, tax, and grand total formatted via `money_math`.
3. On successful order submission, redirects to `/orders/:orderId` (`OrderConfirmationPage`).

## Rules & Edge Cases
- Redirects to `/catalog` with an informational toast if the user opens `/checkout` with an empty cart.
- Re-quotes shipping rates automatically whenever the destination postal code changes.

## Interface & Host Glue
- Mounted in host glue at `/checkout` and `/orders/:orderId`.
