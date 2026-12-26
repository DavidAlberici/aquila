---
capability: calculate_discounts
title: "Evaluate Cart Promotions & Preview Coupons"
slice: promo_pricing
summary: "Validates coupon eligibility windows, minimum spend thresholds, and computes exact minor-unit discount breakdowns."
use_cases:
  - redeem-coupon-and-tier-discounts
  - build-persistent-cart
  - complete-verified-checkout
exports: [evaluateCartPromotions, previewCouponCode]
calls: []
---

# Capability: Evaluate Cart Promotions & Preview Coupons

## Flow & Payloads
- `previewCouponCode({ code, subtotalMinor, currency })` -> `{ valid, reason?, estimatedDiscountMinor }`.
- `evaluateCartPromotions({ items, couponCode, userId })` -> `{ totalDiscountMinor, freeShipping, lineAllocations }`.

## Rules & Edge Cases
- Discount can never exceed the eligible line subtotal (never produces negative totals).
- Expired or exhausted coupons return structured error codes (`COUPON_EXPIRED`, `MIN_SPEND_NOT_MET`).

## Interface & Host Glue
- Consumed by parent `order_checkout` and sibling `cart_sessions`.
