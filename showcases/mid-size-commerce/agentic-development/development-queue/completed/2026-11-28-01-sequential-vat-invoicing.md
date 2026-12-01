# Work Order: Gap-Free Sequential EU VAT Invoicing

## Queue Metadata
- **ID:** `2026-11-28-01-sequential-vat-invoicing`
- **Created By:** `aquila-cto`
- **Target Slices:** `invoice_ledger, billing_payments`
- **Target Libraries:** `money_math`
- **Depends On:** `none`
- **Resume Branch:** `none`

## 1. Objective & Context
Implemented gap-free fiscal sequence locking in `invoice_ledger` and wired `billing_payments` capture hooks to emit immutable PDF invoices for `automated-invoicing`.

## 5. Execution Receipt (Filled by CTEO)
- Merged into `dev` on `2026-11-28`; 42 unit & concurrency tests passing.
