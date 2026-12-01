---
capability: audit_scim_directory_metrics
title: "Inspect ScimDirectory Telemetry"
slice: scim_directory
summary: "Implements inspect scimdirectory telemetry inside scim_directory with strict tenant isolation and idempotent contracts."
purposes:
  - scim-user-sync
exports: [getScimDirectoryMetrics]
calls: []
---

# Capability: Inspect ScimDirectory Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getScimDirectoryMetrics` via `aquila-slices/scim_directory/index.ts`.
