---
capability: execute_vendor_catalogs
title: "Sync Vendor SKU Price Lists"
slice: vendor_catalogs
summary: "Implements sync vendor sku price lists inside vendor_catalogs with strict tenant isolation and idempotent contracts."
purposes:
  - sync-vendor-pricing
exports: [executeVendorCatalogs, queryVendorCatalogs]
calls: []
---

# Capability: Sync Vendor SKU Price Lists

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeVendorCatalogs`, `queryVendorCatalogs` via `aquila-slices/vendor_catalogs/index.ts`.
