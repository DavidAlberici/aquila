---
slice: anomaly_detector
summary: "Domain slice under analytics_hub implementing Anomaly Detection & Alerts and delegating specialized logic to alert_routing."
parent: analytics_hub
children: [alert_routing]
calls: 
  - slice: alert_routing
    symbols: [executeAlertRouting, queryAlertRouting]
libraries: [telemetry_core, event_bus]
db_prefix: null
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `anomaly_detector`

## Domain & Intent
Domain slice under analytics_hub implementing Anomaly Detection & Alerts and delegating specialized logic to alert_routing.

## Capabilities
- **Detect Real-Time Metric Anomalies** (`capabilities/run_anomaly_detector_primary.md`) — Detect Real-Time Metric Anomalies
- **Configure AnomalyDetector Rules** (`capabilities/configure_anomaly_detector.md`) — Configure AnomalyDetector Rules
- *(Delegated to child slice `alert_routing`)* — Specialized child boundary.

## Database
None — stateless compute/adapter slice.

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
