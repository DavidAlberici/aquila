---
slice: billing_payments
summary: "Root financial boundary managing PSP payment intents, idempotent captures/refunds, webhook reconciliation, and delegating tax invoicing."
parent: null
children: [invoice_ledger]
calls:
  - slice: invoice_ledger
    symbols: [issueOrderInvoice]
  - slice: customer_notifications
    symbols: [sendTransactionalEmail]
libraries: [postgres_client, money_math, observability_kit, ui_primitives]
db_prefix: paymt_
policy:
  preset: locked
  instructions:
    - "PCI-DSS boundary: never log or persist raw PAN, CVV, or PSP secret keys; require Finance Lead approval for any modification."
---

# Aquila Slice: `billing_payments`

## Domain & Intent
Isolates Stripe/Adyen payment intent lifecycles, 3DS challenges, webhook signature verification, and refund issuance (`paymt_intents`, `paymt_events`). Delegates immutable tax invoice generation to child slice `invoice_ledger`.

## Capabilities
- **Process Payment Intents** (`capabilities/process_payment_intents.md`) — Authorizes, captures, and refunds payments, and renders the customer billing portal.
- *(Delegated to child slice `invoice_ledger`)* — Sequential VAT invoice generation and accounting exports.

## Database
### `paymt_intents`
- `id` (uuid): Primary key
- `order_id` (uuid): Unique logical order reference
- `psp_provider` (text): `stripe` | `adyen`
- `psp_intent_id` (text): Unique external PSP reference
- `amount_minor` (integer): Authorized amount in minor units
- `currency` (char(3)): ISO-4217 currency code
- `status` (text): `requires_action` | `authorized` | `captured` | `refunded` | `failed`
- `created_at` (timestamptz): Creation timestamp

### `paymt_events`
- `id` (uuid): Primary key
- `psp_event_id` (text): Unique webhook deduplication ID
- `event_type` (text): PSP webhook event name
- `processed_at` (timestamptz): Processing timestamp

## Non-Functional Requirements
- **Compliance:** Strictly SAQ-A PCI scope; card fields are hosted via PSP Elements only.
- **Reliability:** Webhook handlers must be idempotent on `psp_event_id` and return `200 OK` within 2 seconds.
