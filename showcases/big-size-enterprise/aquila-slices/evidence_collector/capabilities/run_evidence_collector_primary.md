---
capability: run_evidence_collector_primary
title: "Compile Automated SOC2 Evidence Packs"
slice: evidence_collector
summary: "Implements compile automated soc2 evidence packs inside evidence_collector with strict tenant isolation and idempotent contracts."
purposes:
  - compile-soc2-evidence
exports: [runEvidenceCollector, getEvidenceCollectorStatus]
calls: 
  - slice: policy_attestations
    symbols: [executePolicyAttestations, queryPolicyAttestations]
---

# Capability: Compile Automated SOC2 Evidence Packs

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runEvidenceCollector`, `getEvidenceCollectorStatus` via `aquila-slices/evidence_collector/index.ts`.
