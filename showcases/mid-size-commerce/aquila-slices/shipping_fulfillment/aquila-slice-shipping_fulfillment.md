---
slice: shipping_fulfillment
summary: "Root logistics slice handling multi-carrier shipping rate quotes, warehouse pick-pack dispatch, label printing, and live parcel tracking."
parent: null
children: []
calls:
  - slice: customer_notifications
    symbols: [sendTransactionalEmail, sendSmsAlert]
libraries: [postgres_client, money_math, observability_kit, ui_primitives]
db_prefix: shipp_
policy:
  preset: plan-gated
  instructions:
    - "Carrier API credentials and label generation changes require an approved CTEO plan before implementation."
---

# Aquila Slice: `shipping_fulfillment`

## Domain & Intent
Abstracts DHL, UPS, and local courier APIs behind a unified quoting and dispatch boundary (`shipp_shipments`, `shipp_tracking_events`), proactively pushing delivery milestones to `customer_notifications`.

## Capabilities
- **Quote & Dispatch Parcels** (`capabilities/quote_and_dispatch_parcels.md`) — Live rate quotes at checkout, warehouse shipment enqueueing, and customer tracking UI.

## Database
### `shipp_shipments`
- `id` (uuid): Primary key
- `order_id` (uuid): Logical order reference
- `carrier_code` (text): `dhl_express` | `ups_ground` | `correos_es`
- `tracking_code` (text): Unique carrier tracking number
- `status` (text): `queued` | `label_printed` | `in_transit` | `out_for_delivery` | `delivered`
- `shipping_cost_minor` (integer): Actual carrier label cost in minor units
- `dispatched_at` (timestamptz): Carrier handoff timestamp

### `shipp_tracking_events`
- `id` (uuid): Primary key
- `shipment_id` (uuid): References `shipp_shipments.id`
- `checkpoint_code` (text): Normalized carrier milestone code
- `location_label` (text): Hub city/country label
- `occurred_at` (timestamptz): Carrier event timestamp

## Non-Functional Requirements
- **Latency:** `quoteShippingRates` must return within `400ms` p95 with fallback table rates if a carrier API times out.
- **Webhooks:** Carrier tracking webhooks deduplicate on `(shipment_id, checkpoint_code, occurred_at)`.
