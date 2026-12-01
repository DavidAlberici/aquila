---
capability: execute_api_key_vault
title: "Issue & Rotate Service API Keys"
slice: api_key_vault
summary: "Implements issue & rotate service api keys inside api_key_vault with strict tenant isolation and idempotent contracts."
purposes:
  - rotate-api-keys
exports: [executeApiKeyVault, queryApiKeyVault]
calls: []
---

# Capability: Issue & Rotate Service API Keys

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeApiKeyVault`, `queryApiKeyVault` via `aquila-slices/api_key_vault/index.ts`.
