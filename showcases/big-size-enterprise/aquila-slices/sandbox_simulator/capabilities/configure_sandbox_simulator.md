---
capability: configure_sandbox_simulator
title: "Configure SandboxSimulator Rules"
slice: sandbox_simulator
summary: "Implements configure sandboxsimulator rules inside sandbox_simulator with strict tenant isolation and idempotent contracts."
purposes:
  - simulate-sandbox-events
exports: [SandboxSimulatorPanel, updateSandboxSimulatorConfig]
calls: []
---

# Capability: Configure SandboxSimulator Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `SandboxSimulatorPanel`, `updateSandboxSimulatorConfig` via `aquila-slices/sandbox_simulator/index.ts`.
