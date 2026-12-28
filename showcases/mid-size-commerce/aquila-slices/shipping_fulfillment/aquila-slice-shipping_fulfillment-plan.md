---
slice: shipping_fulfillment
summary: "Active cteo plan lock: adding FedEx Priority carrier adapter and multi-parcel split-shipment support."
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
    - "Awaiting human approval in agentic-development/queues/human/pending/2026-11-30-02-fedex-carrier-adapter.md before execution."
---

# Aquila Slice Plan: `shipping_fulfillment`

## Domain & Intent
Plan lock held by `aquila-cteo` for work order `2026-11-30-02-fedex-carrier-adapter` (escalated to `queues/human/pending/`, `reason: policy-plan-gated`) to add FedEx Priority quoting and split-parcel tracking.
