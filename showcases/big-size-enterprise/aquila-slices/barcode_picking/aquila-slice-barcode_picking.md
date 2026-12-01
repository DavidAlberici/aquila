---
slice: barcode_picking
summary: "Leaf specialist slice under warehouse_wms dedicated to guide handheld pick & pack waves."
parent: warehouse_wms
children: []
calls: []
libraries: [telemetry_core, form_kit]
db_prefix: null
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `barcode_picking`

## Domain & Intent
Leaf specialist slice under warehouse_wms dedicated to guide handheld pick & pack waves.

## Capabilities
- **Guide Handheld Pick & Pack Waves** (`capabilities/execute_barcode_picking.md`) — Guide Handheld Pick & Pack Waves
- **Inspect BarcodePicking Telemetry** (`capabilities/audit_barcode_picking_metrics.md`) — Inspect BarcodePicking Telemetry

## Database
None — stateless compute/adapter slice.

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
