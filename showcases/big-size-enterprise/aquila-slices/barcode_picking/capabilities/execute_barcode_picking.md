---
capability: execute_barcode_picking
title: "Guide Handheld Pick & Pack Waves"
slice: barcode_picking
summary: "Implements guide handheld pick & pack waves inside barcode_picking with strict tenant isolation and idempotent contracts."
purposes:
  - guide-pick-pack
exports: [executeBarcodePicking, queryBarcodePicking]
calls: []
---

# Capability: Guide Handheld Pick & Pack Waves

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeBarcodePicking`, `queryBarcodePicking` via `aquila-slices/barcode_picking/index.ts`.
