---
library: telemetry_core
summary: "OpenTelemetry tracing, structured JSON logging, and Prometheus metrics."
scope: universal
libraries: []
exports: [createLogger, startSpan, emitMetric]
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Library: `telemetry_core`

## Purpose
OpenTelemetry tracing, structured JSON logging, and Prometheus metrics.

## Exposed API & Usage
Exports: `createLogger`, `startSpan`, `emitMetric`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
