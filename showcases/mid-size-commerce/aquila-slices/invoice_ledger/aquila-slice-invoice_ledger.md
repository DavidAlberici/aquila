---
slice: invoice_ledger
summary: "Child slice of billing_payments owning sequential tax invoice numbers, immutable PDF archival metadata, and accounting CSV exports."
parent: billing_payments
children: []
calls: []
libraries: [postgres_client, money_math, observability_kit]
db_prefix: invoi_
policy:
  preset: migration-gated
  instructions:
    - "Invoice numbers must be strictly gap-free per fiscal year; rows in invoi_documents are append-only (never UPDATE or DELETE)."
---

# Aquila Slice: `invoice_ledger`

## Domain & Intent
Guarantees EU/US tax-audit compliance by storing immutable invoice headers (`invoi_documents`) and credit notes, separate from volatile PSP payment state.

## Capabilities
- **Generate Tax Invoices** (`capabilities/generate_tax_invoices.md`) — Issues gap-free sequential invoices, lists customer invoices, and exports monthly ERP CSVs.

## Database
### `invoi_documents`
- `id` (uuid): Primary key
- `invoice_number` (text): Unique gap-free fiscal sequence (e.g. `INV-2026-000841`)
- `order_id` (uuid): Logical order reference
- `customer_id` (uuid): Logical customer reference
- `document_type` (text): `invoice` | `credit_note`
- `net_minor` (integer): Pre-tax net total in minor units
- `tax_minor` (integer): Tax total in minor units
- `gross_minor` (integer): Gross total in minor units
- `currency` (char(3)): ISO-4217 currency code
- `pdf_storage_key` (text): Immutable object-storage key
- `issued_at` (timestamptz): Issuance timestamp

## Non-Functional Requirements
- **Retention:** Invoice records and PDF blobs are retained for 10 years under WORM object-lock policies.
