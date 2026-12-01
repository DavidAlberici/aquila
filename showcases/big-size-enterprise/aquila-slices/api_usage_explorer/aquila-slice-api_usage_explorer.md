---
slice: api_usage_explorer
summary: "Leaf specialist slice under sandbox_simulator dedicated to inspect partner api error logs."
parent: sandbox_simulator
children: []
calls: []
libraries: [telemetry_core, chart_engine]
db_prefix: null
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `api_usage_explorer`

## Domain & Intent
Leaf specialist slice under sandbox_simulator dedicated to inspect partner api error logs.

## Capabilities
- **Inspect Partner API Error Logs** (`capabilities/execute_api_usage_explorer.md`) — Inspect Partner API Error Logs
- **Inspect ApiUsageExplorer Telemetry** (`capabilities/audit_api_usage_explorer_metrics.md`) — Inspect ApiUsageExplorer Telemetry

## Database
None — stateless compute/adapter slice.

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
