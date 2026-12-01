---
capability: configure_evidence_collector
title: "Configure EvidenceCollector Rules"
slice: evidence_collector
summary: "Implements configure evidencecollector rules inside evidence_collector with strict tenant isolation and idempotent contracts."
purposes:
  - compile-soc2-evidence
exports: [EvidenceCollectorPanel, updateEvidenceCollectorConfig]
calls: []
---

# Capability: Configure EvidenceCollector Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `EvidenceCollectorPanel`, `updateEvidenceCollectorConfig` via `aquila-slices/evidence_collector/index.ts`.
