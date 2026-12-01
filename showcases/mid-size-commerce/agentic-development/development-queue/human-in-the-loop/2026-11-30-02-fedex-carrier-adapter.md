# Work Order: FedEx Priority Carrier Adapter & Split Shipments

## Queue Metadata
- **ID:** `2026-11-30-02-fedex-carrier-adapter`
- **Created By:** `aquila-cto`
- **Target Slices:** `shipping_fulfillment`
- **Target Libraries:** `none`
- **Depends On:** `none`
- **Resume Branch:** `cteo/2026-11-30-02-fedex-carrier-adapter`

## 1. Objective & Context
Integrate FedEx Priority Express quoting and multi-parcel split shipments into `shipping_fulfillment` to improve EU-to-US delivery SLAs under `dispatch-shipments`.

## 2. Target Slice / Library Specifications
- Paused because `shipping_fulfillment` enforces `policy.preset: plan-gated`.
- CTEO drafted `aquila-slices/shipping_fulfillment/aquila-slice-shipping_fulfillment-plan.md` locking the slice until human review.

## 4. Human Decisions / Approvals Log
- `2026-11-30: [APPROVAL_NEEDED] Review FedEx API credential vault mapping and split-parcel table schema in aquila-slice-shipping_fulfillment-plan.md.`

## 5. Execution Receipt (Filled by CTEO)
- Paused in `human-in-the-loop/` awaiting plan approval.
