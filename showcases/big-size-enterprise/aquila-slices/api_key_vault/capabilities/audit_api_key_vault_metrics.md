---
capability: audit_api_key_vault_metrics
title: "Inspect ApiKeyVault Telemetry"
slice: api_key_vault
summary: "Implements inspect apikeyvault telemetry inside api_key_vault with strict tenant isolation and idempotent contracts."
purposes:
  - rotate-api-keys
exports: [getApiKeyVaultMetrics]
calls: []
---

# Capability: Inspect ApiKeyVault Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getApiKeyVaultMetrics` via `aquila-slices/api_key_vault/index.ts`.
