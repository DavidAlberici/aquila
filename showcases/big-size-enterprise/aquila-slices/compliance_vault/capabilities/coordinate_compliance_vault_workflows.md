---
capability: coordinate_compliance_vault_workflows
title: "Coordinate ComplianceVault Workflows"
slice: compliance_vault
summary: "Implements coordinate compliancevault workflows inside compliance_vault with strict tenant isolation and idempotent contracts."
purposes:
  - fulfill-dsar-requests
exports: [executeComplianceVaultAction, verifyComplianceVaultState]
calls: []
---

# Capability: Coordinate ComplianceVault Workflows

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/compliance/workflows` and exports `executeComplianceVaultAction`, `verifyComplianceVaultState`.
