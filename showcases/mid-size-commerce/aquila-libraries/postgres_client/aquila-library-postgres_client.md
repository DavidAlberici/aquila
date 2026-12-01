---
library: postgres_client
summary: "Pooled PostgreSQL connection manager, Drizzle ORM transaction wrapper, and read-replica routing with automatic query tracing."
scope: backend
libraries: [observability_kit]
exports: [getDbPool, withTransaction, withReadReplica, runHealthCheck]
policy:
  preset: locked
  instructions:
    - "Requires Staff Engineer approval before modifying pool limits, isolation levels, or TLS settings."
---

# Aquila Library: `postgres_client`

## Purpose
Owns the singleton PostgreSQL connection pool, transaction lifecycle helpers, and slow-query instrumentation. Slices import `withTransaction` to access only their own `<5-char>_` tables.

## Exposed API & Usage
```ts
import { withTransaction } from '@libraries/postgres_client';

const receipt = await withTransaction(async (tx) => {
  return tx.insert(orderHeaders).values(payload).returning();
});
```

## Non-Functional Requirements
- Enforces `statement_timeout = 8000ms` on web request pools and `sslmode=verify-full` in production.
- Emits `db_query_duration_ms` histograms via `observability_kit` for every query > 50ms.
