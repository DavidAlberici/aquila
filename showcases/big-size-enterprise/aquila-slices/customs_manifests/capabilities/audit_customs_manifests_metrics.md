---
capability: audit_customs_manifests_metrics
title: "Inspect CustomsManifests Telemetry"
slice: customs_manifests
summary: "Implements inspect customsmanifests telemetry inside customs_manifests with strict tenant isolation and idempotent contracts."
purposes:
  - generate-customs-docs
exports: [getCustomsManifestsMetrics]
calls: []
---

# Capability: Inspect CustomsManifests Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getCustomsManifestsMetrics` via `aquila-slices/customs_manifests/index.ts`.
