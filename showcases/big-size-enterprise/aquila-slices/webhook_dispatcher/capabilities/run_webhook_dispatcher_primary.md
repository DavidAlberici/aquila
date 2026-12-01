---
capability: run_webhook_dispatcher_primary
title: "Deliver HMAC-Signed Webhooks"
slice: webhook_dispatcher
summary: "Implements deliver hmac-signed webhooks inside webhook_dispatcher with strict tenant isolation and idempotent contracts."
purposes:
  - deliver-signed-webhooks
exports: [runWebhookDispatcher, getWebhookDispatcherStatus]
calls: 
  - slice: delivery_replay
    symbols: [executeDeliveryReplay, queryDeliveryReplay]
  - slice: marketplace_listings
    symbols: [getMarketplaceListingsStatus]
---

# Capability: Deliver HMAC-Signed Webhooks

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `runWebhookDispatcher`, `getWebhookDispatcherStatus` via `aquila-slices/webhook_dispatcher/index.ts`.
