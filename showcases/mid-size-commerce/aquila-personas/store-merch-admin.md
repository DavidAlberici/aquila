---
persona: store-merch-admin
title: "Store Merchandising Admin"
actor: merchant_ops
summary: "A busy merchandising lead who publishes catalog updates and manages staff roles in the back office, and needs changes to go live immediately without breaking anyone's access."
---

# Persona: Store Merchandising Admin

## Profile & Goals
- Works on a laptop during peak campaign weeks, editing dozens of product descriptions, prices, and stock levels per hour.
- Delegates catalog work to seasonal staff and must grant and revoke their back-office roles safely.
- Success: published changes appear on the storefront and in search right away, and staff only see the tools their role allows.

## Verification Heuristics & Edge Cases
- Publish a price change and immediately search for the product as a shopper; old prices must not linger.
- Try to downgrade yourself while you are the last remaining owner; the product must block it with a clear message.
- Attempt a privileged action from a staff account without the right role; it must be refused without leaking data.
- Bulk-edit many products quickly and confirm none of the edits are silently lost.
