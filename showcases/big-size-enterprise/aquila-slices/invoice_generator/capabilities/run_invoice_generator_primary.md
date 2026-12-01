---
capability: run_invoice_generator_primary
title: "Issue Enterprise PDF Invoices"
slice: invoice_generator
summary: "Implements issue enterprise pdf invoices inside invoice_generator with strict tenant isolation and idempotent contracts."
purposes:
  - issue-enterprise-invoices
exports: [runInvoiceGenerator, getInvoiceGeneratorStatus]
calls: 
  - slice: dunning_recovery
    symbols: [executeDunningRecovery, queryDunningRecovery]
---

# Capability: Issue Enterprise PDF Invoices

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runInvoiceGenerator`, `getInvoiceGeneratorStatus` via `aquila-slices/invoice_generator/index.ts`.
