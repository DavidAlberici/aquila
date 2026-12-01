---
capability: execute_siem_forwarder
title: "Stream Audit Logs to Customer SIEM"
slice: siem_forwarder
summary: "Implements stream audit logs to customer siem inside siem_forwarder with strict tenant isolation and idempotent contracts."
purposes:
  - stream-siem-logs
exports: [executeSiemForwarder, querySiemForwarder]
calls: []
---

# Capability: Stream Audit Logs to Customer SIEM

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeSiemForwarder`, `querySiemForwarder` via `aquila-slices/siem_forwarder/index.ts`.
