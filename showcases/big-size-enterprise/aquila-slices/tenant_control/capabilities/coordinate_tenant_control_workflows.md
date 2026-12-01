---
capability: coordinate_tenant_control_workflows
title: "Coordinate TenantControl Workflows"
slice: tenant_control
summary: "Implements coordinate tenantcontrol workflows inside tenant_control with strict tenant isolation and idempotent contracts."
purposes:
  - saml-oidc-login
exports: [executeTenantControlAction, verifyTenantControlState]
calls: []
---

# Capability: Coordinate TenantControl Workflows

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/tenants/workflows` and exports `executeTenantControlAction`, `verifyTenantControlState`.
