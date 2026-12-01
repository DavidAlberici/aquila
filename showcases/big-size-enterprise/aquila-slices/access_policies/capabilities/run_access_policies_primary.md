---
capability: run_access_policies_primary
title: "Manage Custom RBAC Roles"
slice: access_policies
summary: "Implements manage custom rbac roles inside access_policies with strict tenant isolation and idempotent contracts."
purposes:
  - manage-rbac-roles
exports: [runAccessPolicies, getAccessPoliciesStatus]
calls: 
  - slice: api_key_vault
    symbols: [executeApiKeyVault, queryApiKeyVault]
---

# Capability: Manage Custom RBAC Roles

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runAccessPolicies`, `getAccessPoliciesStatus` via `aquila-slices/access_policies/index.ts`.
