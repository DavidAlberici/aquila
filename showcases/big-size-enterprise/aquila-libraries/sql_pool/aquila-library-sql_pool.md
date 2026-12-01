---
library: sql_pool
summary: "PostgreSQL connection pool, Drizzle transaction helpers, and slow-query tracing."
scope: backend
libraries: [telemetry_core]
exports: [withTx, withReplica, poolHealth]
policy:
  preset: locked
  instructions: []
---

# Aquila Library: `sql_pool`

## Purpose
PostgreSQL connection pool, Drizzle transaction helpers, and slow-query tracing.

## Exposed API & Usage
Exports: `withTx`, `withReplica`, `poolHealth`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
