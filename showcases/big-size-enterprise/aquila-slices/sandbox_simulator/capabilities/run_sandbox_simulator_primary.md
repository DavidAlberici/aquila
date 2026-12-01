---
capability: run_sandbox_simulator_primary
title: "Simulate Sandbox Test Events"
slice: sandbox_simulator
summary: "Implements simulate sandbox test events inside sandbox_simulator with strict tenant isolation and idempotent contracts."
purposes:
  - simulate-sandbox-events
exports: [runSandboxSimulator, getSandboxSimulatorStatus]
calls: 
  - slice: api_usage_explorer
    symbols: [executeApiUsageExplorer, queryApiUsageExplorer]
---

# Capability: Simulate Sandbox Test Events

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runSandboxSimulator`, `getSandboxSimulatorStatus` via `aquila-slices/sandbox_simulator/index.ts`.
