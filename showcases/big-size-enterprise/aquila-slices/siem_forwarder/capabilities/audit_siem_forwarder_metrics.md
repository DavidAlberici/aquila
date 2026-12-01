---
capability: audit_siem_forwarder_metrics
title: "Inspect SiemForwarder Telemetry"
slice: siem_forwarder
summary: "Implements inspect siemforwarder telemetry inside siem_forwarder with strict tenant isolation and idempotent contracts."
purposes:
  - stream-siem-logs
exports: [getSiemForwarderMetrics]
calls: []
---

# Capability: Inspect SiemForwarder Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getSiemForwarderMetrics` via `aquila-slices/siem_forwarder/index.ts`.
