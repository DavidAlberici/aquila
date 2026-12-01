---
capability: run_audit_trail_primary
title: "Record Hash-Chained Audit Events"
slice: audit_trail
summary: "Implements record hash-chained audit events inside audit_trail with strict tenant isolation and idempotent contracts."
purposes:
  - record-immutable-audits
exports: [runAuditTrail, getAuditTrailStatus]
calls: 
  - slice: siem_forwarder
    symbols: [executeSiemForwarder, querySiemForwarder]
  - slice: dsar_workflows
    symbols: [getDsarWorkflowsStatus]
---

# Capability: Record Hash-Chained Audit Events

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runAuditTrail`, `getAuditTrailStatus` via `aquila-slices/audit_trail/index.ts`.
