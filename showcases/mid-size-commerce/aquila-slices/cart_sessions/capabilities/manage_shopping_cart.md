---
capability: manage_shopping_cart
title: "Manage Persistent Shopping Cart & Mini-Cart"
slice: cart_sessions
summary: "Supports adding, updating, and clearing cart items with live sibling coupon preview and a slide-over mini-cart drawer."
use_cases:
  - build-persistent-cart
exports: [getActiveCart, upsertCartLine, clearCartAfterCheckout, MiniCartDrawer]
calls:
  - slice: promo_pricing
    symbols: [previewCouponCode]
---

# Capability: Manage Persistent Shopping Cart & Mini-Cart

## Flow & Payloads
- `upsertCartLine({ basketId, sku, quantity })` inserts or updates `carts_items` (deletes line when `quantity === 0`).
- When a shopper enters a promo code in `MiniCartDrawer`, calls sibling `promo_pricing.previewCouponCode` to display estimated savings before checkout.
- `clearCartAfterCheckout(basketId)` empties the basket atomically after order confirmation.

## Rules & Edge Cases
- Caps per-SKU quantity at 99 units and max distinct SKUs per basket at 50.

## Interface & Host Glue
- `MiniCartDrawer` is rendered globally in the storefront header shell; backend functions are called by parent `order_checkout`.
