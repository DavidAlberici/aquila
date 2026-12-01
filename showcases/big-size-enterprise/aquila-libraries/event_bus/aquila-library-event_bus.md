---
library: event_bus
summary: "Transactional outbox publisher and idempotent consumer helpers."
scope: backend
libraries: [telemetry_core, sql_pool]
exports: [publishOutboxEvent, subscribeTopic]
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Library: `event_bus`

## Purpose
Transactional outbox publisher and idempotent consumer helpers.

## Exposed API & Usage
Exports: `publishOutboxEvent`, `subscribeTopic`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
