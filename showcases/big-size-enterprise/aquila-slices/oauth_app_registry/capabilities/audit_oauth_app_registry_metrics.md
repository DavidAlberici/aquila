---
capability: audit_oauth_app_registry_metrics
title: "Inspect OauthAppRegistry Telemetry"
slice: oauth_app_registry
summary: "Implements inspect oauthappregistry telemetry inside oauth_app_registry with strict tenant isolation and idempotent contracts."
purposes:
  - authorize-oauth-apps
exports: [getOauthAppRegistryMetrics]
calls: []
---

# Capability: Inspect OauthAppRegistry Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getOauthAppRegistryMetrics` via `aquila-slices/oauth_app_registry/index.ts`.
