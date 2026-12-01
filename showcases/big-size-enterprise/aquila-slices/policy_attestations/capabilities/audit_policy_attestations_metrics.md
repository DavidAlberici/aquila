---
capability: audit_policy_attestations_metrics
title: "Inspect PolicyAttestations Telemetry"
slice: policy_attestations
summary: "Implements inspect policyattestations telemetry inside policy_attestations with strict tenant isolation and idempotent contracts."
purposes:
  - track-policy-signoffs
exports: [getPolicyAttestationsMetrics]
calls: []
---

# Capability: Inspect PolicyAttestations Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getPolicyAttestationsMetrics` via `aquila-slices/policy_attestations/index.ts`.
