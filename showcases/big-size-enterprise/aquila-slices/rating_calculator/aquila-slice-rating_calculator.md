---
slice: rating_calculator
summary: "Leaf specialist slice under meter_ingestion dedicated to calculate tiered usage pricing."
parent: meter_ingestion
children: []
calls: []
libraries: [decimal_math, telemetry_core]
db_prefix: null
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `rating_calculator`

## Domain & Intent
Leaf specialist slice under meter_ingestion dedicated to calculate tiered usage pricing.

## Capabilities
- **Calculate Tiered Usage Pricing** (`capabilities/execute_rating_calculator.md`) — Calculate Tiered Usage Pricing
- **Inspect RatingCalculator Telemetry** (`capabilities/audit_rating_calculator_metrics.md`) — Inspect RatingCalculator Telemetry

## Database
None — stateless compute/adapter slice.

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
