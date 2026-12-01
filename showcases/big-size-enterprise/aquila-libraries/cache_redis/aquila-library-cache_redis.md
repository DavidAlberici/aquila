---
library: cache_redis
summary: "Distributed Redis caching, sliding-window rate limiters, and advisory locks."
scope: backend
libraries: [telemetry_core]
exports: [cacheGet, cacheSet, acquireLock]
policy:
  preset: migration-gated
  instructions: []
---

# Aquila Library: `cache_redis`

## Purpose
Distributed Redis caching, sliding-window rate limiters, and advisory locks.

## Exposed API & Usage
Exports: `cacheGet`, `cacheSet`, `acquireLock`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
