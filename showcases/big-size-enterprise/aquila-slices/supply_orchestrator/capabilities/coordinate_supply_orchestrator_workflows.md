---
capability: coordinate_supply_orchestrator_workflows
title: "Coordinate SupplyOrchestrator Workflows"
slice: supply_orchestrator
summary: "Implements coordinate supplyorchestrator workflows inside supply_orchestrator with strict tenant isolation and idempotent contracts."
purposes:
  - track-bin-inventory
exports: [executeSupplyOrchestratorAction, verifySupplyOrchestratorState]
calls: []
---

# Capability: Coordinate SupplyOrchestrator Workflows

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/supply-chain/workflows` and exports `executeSupplyOrchestratorAction`, `verifySupplyOrchestratorState`.
