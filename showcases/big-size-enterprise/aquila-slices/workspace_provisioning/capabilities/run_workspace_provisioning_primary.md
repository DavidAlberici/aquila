---
capability: run_workspace_provisioning_primary
title: "Provision Isolated Workspace"
slice: workspace_provisioning
summary: "Implements provision isolated workspace inside workspace_provisioning with strict tenant isolation and idempotent contracts."
purposes:
  - provision-workspace
exports: [runWorkspaceProvisioning, getWorkspaceProvisioningStatus]
calls: 
  - slice: quota_enforcer
    symbols: [executeQuotaEnforcer, queryQuotaEnforcer]
  - slice: identity_federation
    symbols: [getIdentityFederationStatus]
---

# Capability: Provision Isolated Workspace

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runWorkspaceProvisioning`, `getWorkspaceProvisioningStatus` via `aquila-slices/workspace_provisioning/index.ts`.
