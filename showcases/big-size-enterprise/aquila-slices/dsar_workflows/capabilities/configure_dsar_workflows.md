---
capability: configure_dsar_workflows
title: "Configure DsarWorkflows Rules"
slice: dsar_workflows
summary: "Implements configure dsarworkflows rules inside dsar_workflows with strict tenant isolation and idempotent contracts."
purposes:
  - fulfill-dsar-requests
exports: [DsarWorkflowsPanel, updateDsarWorkflowsConfig]
calls: []
---

# Capability: Configure DsarWorkflows Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `DsarWorkflowsPanel`, `updateDsarWorkflowsConfig` via `aquila-slices/dsar_workflows/index.ts`.
