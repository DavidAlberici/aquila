---
capability: coordinate_analytics_hub_workflows
title: "Coordinate AnalyticsHub Workflows"
slice: analytics_hub
summary: "Implements coordinate analyticshub workflows inside analytics_hub with strict tenant isolation and idempotent contracts."
purposes:
  - run-demand-forecasts
exports: [executeAnalyticsHubAction, verifyAnalyticsHubState]
calls: []
---

# Capability: Coordinate AnalyticsHub Workflows

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/analytics/workflows` and exports `executeAnalyticsHubAction`, `verifyAnalyticsHubState`.
