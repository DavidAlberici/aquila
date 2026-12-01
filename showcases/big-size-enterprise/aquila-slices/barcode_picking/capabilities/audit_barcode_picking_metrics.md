---
capability: audit_barcode_picking_metrics
title: "Inspect BarcodePicking Telemetry"
slice: barcode_picking
summary: "Implements inspect barcodepicking telemetry inside barcode_picking with strict tenant isolation and idempotent contracts."
purposes:
  - guide-pick-pack
exports: [getBarcodePickingMetrics]
calls: []
---

# Capability: Inspect BarcodePicking Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getBarcodePickingMetrics` via `aquila-slices/barcode_picking/index.ts`.
