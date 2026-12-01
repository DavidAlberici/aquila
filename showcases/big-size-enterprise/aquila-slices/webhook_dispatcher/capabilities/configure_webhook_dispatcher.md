---
capability: configure_webhook_dispatcher
title: "Configure WebhookDispatcher Rules"
slice: webhook_dispatcher
summary: "Implements configure webhookdispatcher rules inside webhook_dispatcher with strict tenant isolation and idempotent contracts."
purposes:
  - deliver-signed-webhooks
exports: [WebhookDispatcherPanel, updateWebhookDispatcherConfig]
calls: []
---

# Capability: Configure WebhookDispatcher Rules

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `WebhookDispatcherPanel`, `updateWebhookDispatcherConfig` via `aquila-slices/webhook_dispatcher/index.ts`.
