# Work Order: Split-Shipment Delivery ETA on Order Confirmation

## Queue Metadata
- **ID:** `2026-12-01-03-split-shipment-confirmation-ui`
- **Created By:** `aquila-cto`
- **Target Slices:** `order_checkout, shipping_fulfillment`
- **Target Libraries:** `ui_primitives`
- **Depends On:** `2026-11-30-02-fedex-carrier-adapter.md`
- **Resume Branch:** `none`

## 1. Objective & Context
Display per-parcel carrier ETAs on `OrderConfirmationPage` once multi-parcel split shipments are enabled in `shipping_fulfillment`, advancing `checkout-conversion` and `dispatch-shipments`.

## 4. Human Decisions / Approvals Log
- `2026-12-01: Queued behind 2026-11-30-02-fedex-carrier-adapter.md.`

## 5. Execution Receipt (Filled by CTEO)
- Pending in `queue/` (blocked on `Depends On` + active `shipping_fulfillment` `-plan.md` lock).
