---
persona: guest-shopper
title: "First-Time Mobile Guest Shopper"
actor: shopper
summary: "A first-time buyer on a phone who has never created an account, wants to find one product fast, and abandons at the first confusing or slow step."
focus_use_cases:
  - inspect-product-availability
  - filter-products-by-facets
  - build-persistent-cart
  - redeem-coupon-and-tier-discounts
  - complete-verified-checkout
---

# Persona: First-Time Mobile Guest Shopper

## Profile & Goals
- Shops from a mid-range phone on patchy mobile data, often one-handed while commuting.
- Arrives from a social ad for a specific product, does not want to create an account, and expects prices in their local currency.
- Success: finds the product, sees whether their size is available, applies a promo code from the ad, and pays as a guest in under three minutes.

## Verification Heuristics & Edge Cases
- Misspell product names and use partial words; filters and counts must stay consistent with what is actually purchasable.
- Reload the page and switch tabs mid-checkout; the basket must survive.
- Enter non-US address formats (EU postcodes, apartment suffixes) and accented characters.
- Paste an expired promo code and expect a clear, friendly explanation instead of a generic error.
- Tap "Pay" twice on a slow connection; the shopper must never be charged twice.
