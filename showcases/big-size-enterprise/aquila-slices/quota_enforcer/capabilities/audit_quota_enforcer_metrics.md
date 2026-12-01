---
capability: audit_quota_enforcer_metrics
title: "Inspect QuotaEnforcer Telemetry"
slice: quota_enforcer
summary: "Implements inspect quotaenforcer telemetry inside quota_enforcer with strict tenant isolation and idempotent contracts."
purposes:
  - enforce-resource-quotas
exports: [getQuotaEnforcerMetrics]
calls: []
---

# Capability: Inspect QuotaEnforcer Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getQuotaEnforcerMetrics` via `aquila-slices/quota_enforcer/index.ts`.
