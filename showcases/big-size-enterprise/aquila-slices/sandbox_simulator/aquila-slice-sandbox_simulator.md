---
slice: sandbox_simulator
summary: "Domain slice under partner_gateway implementing Developer Sandbox & Telemetry and delegating specialized logic to api_usage_explorer."
parent: partner_gateway
children: [api_usage_explorer]
calls: 
  - slice: api_usage_explorer
    symbols: [executeApiUsageExplorer, queryApiUsageExplorer]
libraries: [telemetry_core, feature_flags]
db_prefix: null
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Slice: `sandbox_simulator`

## Domain & Intent
Domain slice under partner_gateway implementing Developer Sandbox & Telemetry and delegating specialized logic to api_usage_explorer.

## Capabilities
- **Simulate Sandbox Test Events** (`capabilities/run_sandbox_simulator_primary.md`) — Simulate Sandbox Test Events
- **Configure SandboxSimulator Rules** (`capabilities/configure_sandbox_simulator.md`) — Configure SandboxSimulator Rules
- *(Delegated to child slice `api_usage_explorer`)* — Specialized child boundary.

## Database
None — stateless compute/adapter slice.

## Non-Functional Requirements
- Multi-tenant isolation enforced on every query and cache key.
- p95 latency target `< 120ms`; structured OpenTelemetry tracing via `telemetry_core`.
