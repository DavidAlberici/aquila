---
capability: manage_compliance_vault_console
title: "ComplianceVault Console & Overview"
slice: compliance_vault
summary: "Implements compliancevault console & overview inside compliance_vault with strict tenant isolation and idempotent contracts."
purposes:
  - record-immutable-audits
exports: [ComplianceVaultPage, getComplianceVaultSummary]
calls: 
  - slice: audit_trail
    symbols: [runAuditTrail, getAuditTrailStatus]
  - slice: dsar_workflows
    symbols: [runDsarWorkflows, getDsarWorkflowsStatus]
  - slice: evidence_collector
    symbols: [runEvidenceCollector, getEvidenceCollectorStatus]
  - slice: tenant_control
    symbols: [getTenantControlSummary]
  - slice: billing_engine
    symbols: [getBillingEngineSummary]
  - slice: partner_gateway
    symbols: [getPartnerGatewaySummary]
---

# Capability: ComplianceVault Console & Overview

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/compliance` and exports `ComplianceVaultPage`, `getComplianceVaultSummary`.
