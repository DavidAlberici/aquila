---
capability: execute_policy_attestations
title: "Track Annual Staff Policy Attestations"
slice: policy_attestations
summary: "Implements track annual staff policy attestations inside policy_attestations with strict tenant isolation and idempotent contracts."
purposes:
  - track-policy-signoffs
exports: [executePolicyAttestations, queryPolicyAttestations]
calls: []
---

# Capability: Track Annual Staff Policy Attestations

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executePolicyAttestations`, `queryPolicyAttestations` via `aquila-slices/policy_attestations/index.ts`.
