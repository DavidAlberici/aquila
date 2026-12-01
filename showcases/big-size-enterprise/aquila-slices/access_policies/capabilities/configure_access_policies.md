---
capability: configure_access_policies
title: "Configure AccessPolicies Rules"
slice: access_policies
summary: "Implements configure accesspolicies rules inside access_policies with strict tenant isolation and idempotent contracts."
purposes:
  - manage-rbac-roles
exports: [AccessPoliciesPanel, updateAccessPoliciesConfig]
calls: []
---

# Capability: Configure AccessPolicies Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `AccessPoliciesPanel`, `updateAccessPoliciesConfig` via `aquila-slices/access_policies/index.ts`.
