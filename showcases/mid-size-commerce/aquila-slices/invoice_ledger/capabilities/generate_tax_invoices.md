---
capability: generate_tax_invoices
title: "Generate Sequential Tax Invoices & ERP Exports"
slice: invoice_ledger
summary: "Mints gap-free fiscal invoices and credit notes on payment settlement and provides monthly accounting CSV feeds."
use_cases:
  - reconcile-fiscal-invoices
exports: [issueOrderInvoice, listAccountInvoices, exportAccountingCsv]
calls: []
---

# Capability: Generate Sequential Tax Invoices & ERP Exports

## Flow & Payloads
- `issueOrderInvoice({ orderId, customerId, lineItems, taxBreakdown, currency })` acquires a fiscal sequence lock, inserts `invoi_documents`, and renders an archival PDF.
- `listAccountInvoices(customerId)` returns paginated invoice metadata with signed 5-minute download URLs.
- `exportAccountingCsv({ year, month })` streams RFC-4180 CSV rows for ERP import.

## Rules & Edge Cases
- Adjustments after issuance must create a linked `credit_note` document rather than mutating the original invoice.

## Interface & Host Glue
- Called by parent `billing_payments` on settlement and exposed in `/billing/invoices`.
