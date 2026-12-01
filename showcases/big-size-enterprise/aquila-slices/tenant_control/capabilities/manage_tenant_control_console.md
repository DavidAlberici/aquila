---
capability: manage_tenant_control_console
title: "TenantControl Console & Overview"
slice: tenant_control
summary: "Implements tenantcontrol console & overview inside tenant_control with strict tenant isolation and idempotent contracts."
purposes:
  - tenant-onboarding
exports: [TenantControlPage, getTenantControlSummary]
calls: 
  - slice: workspace_provisioning
    symbols: [runWorkspaceProvisioning, getWorkspaceProvisioningStatus]
  - slice: identity_federation
    symbols: [runIdentityFederation, getIdentityFederationStatus]
  - slice: access_policies
    symbols: [runAccessPolicies, getAccessPoliciesStatus]
---

# Capability: TenantControl Console & Overview

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/tenants` and exports `TenantControlPage`, `getTenantControlSummary`.
