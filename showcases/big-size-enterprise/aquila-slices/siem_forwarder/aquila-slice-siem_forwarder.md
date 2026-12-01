---
slice: siem_forwarder
summary: "Leaf specialist slice under audit_trail dedicated to stream audit logs to customer siem."
parent: audit_trail
children: []
calls: []
libraries: [telemetry_core, event_bus]
db_prefix: null
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice: `siem_forwarder`

## Domain & Intent
Leaf specialist slice under audit_trail dedicated to stream audit logs to customer siem.

## Capabilities
- **Stream Audit Logs to Customer SIEM** (`capabilities/execute_siem_forwarder.md`) — Stream Audit Logs to Customer SIEM
- **Inspect SiemForwarder Telemetry** (`capabilities/audit_siem_forwarder_metrics.md`) — Inspect SiemForwarder Telemetry

## Database
None — stateless compute/adapter slice.

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
