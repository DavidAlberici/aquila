---
capability: run_dsar_workflows_primary
title: "Fulfill GDPR Export & Erasure Requests"
slice: dsar_workflows
summary: "Implements fulfill gdpr export & erasure requests inside dsar_workflows with strict tenant isolation and idempotent contracts."
purposes:
  - fulfill-dsar-requests
exports: [runDsarWorkflows, getDsarWorkflowsStatus]
calls: 
  - slice: retention_sweeper
    symbols: [executeRetentionSweeper, queryRetentionSweeper]
  - slice: evidence_collector
    symbols: [getEvidenceCollectorStatus]
---

# Capability: Fulfill GDPR Export & Erasure Requests

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runDsarWorkflows`, `getDsarWorkflowsStatus` via `aquila-slices/dsar_workflows/index.ts`.
