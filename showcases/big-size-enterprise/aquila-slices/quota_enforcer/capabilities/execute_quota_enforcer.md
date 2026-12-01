---
capability: execute_quota_enforcer
title: "Enforce Tenant Resource Quotas"
slice: quota_enforcer
summary: "Implements enforce tenant resource quotas inside quota_enforcer with strict tenant isolation and idempotent contracts."
purposes:
  - enforce-resource-quotas
exports: [executeQuotaEnforcer, queryQuotaEnforcer]
calls: []
---

# Capability: Enforce Tenant Resource Quotas

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeQuotaEnforcer`, `queryQuotaEnforcer` via `aquila-slices/quota_enforcer/index.ts`.
