---
capability: execute_alert_routing
title: "Route Pager & Slack Alerts"
slice: alert_routing
summary: "Implements route pager & slack alerts inside alert_routing with strict tenant isolation and idempotent contracts."
purposes:
  - route-incident-alerts
exports: [executeAlertRouting, queryAlertRouting]
calls: []
---

# Capability: Route Pager & Slack Alerts

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeAlertRouting`, `queryAlertRouting` via `aquila-slices/alert_routing/index.ts`.
