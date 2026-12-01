---
capability: configure_invoice_generator
title: "Configure InvoiceGenerator Rules"
slice: invoice_generator
summary: "Implements configure invoicegenerator rules inside invoice_generator with strict tenant isolation and idempotent contracts."
purposes:
  - issue-enterprise-invoices
exports: [InvoiceGeneratorPanel, updateInvoiceGeneratorConfig]
calls: []
---

# Capability: Configure InvoiceGenerator Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `InvoiceGeneratorPanel`, `updateInvoiceGeneratorConfig` via `aquila-slices/invoice_generator/index.ts`.
