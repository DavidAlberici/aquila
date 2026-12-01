---
capability: audit_vendor_catalogs_metrics
title: "Inspect VendorCatalogs Telemetry"
slice: vendor_catalogs
summary: "Implements inspect vendorcatalogs telemetry inside vendor_catalogs with strict tenant isolation and idempotent contracts."
purposes:
  - sync-vendor-pricing
exports: [getVendorCatalogsMetrics]
calls: []
---

# Capability: Inspect VendorCatalogs Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getVendorCatalogsMetrics` via `aquila-slices/vendor_catalogs/index.ts`.
