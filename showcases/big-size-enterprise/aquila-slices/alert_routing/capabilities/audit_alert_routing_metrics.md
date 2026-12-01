---
capability: audit_alert_routing_metrics
title: "Inspect AlertRouting Telemetry"
slice: alert_routing
summary: "Implements inspect alertrouting telemetry inside alert_routing with strict tenant isolation and idempotent contracts."
purposes:
  - route-incident-alerts
exports: [getAlertRoutingMetrics]
calls: []
---

# Capability: Inspect AlertRouting Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getAlertRoutingMetrics` via `aquila-slices/alert_routing/index.ts`.
