---
library: observability_kit
summary: "Structured JSON logger, OpenTelemetry trace context propagation, and Prometheus metric helpers for backend and browser telemetry."
scope: universal
libraries: []
exports: [createLogger, withSpan, recordCounter, recordLatencyMs]
policy:
  preset: plan-gated
  instructions:
    - "Redact PII fields (email, cardNumber, authorization, password) automatically before log serialization."
---

# Aquila Library: `observability_kit`

## Purpose
Standardizes structured logging, distributed tracing (`traceparent`), and SLO metric emission across all vertical slices and backend infrastructure libraries.

## Exposed API & Usage
```ts
import { createLogger, withSpan, recordLatencyMs } from '@libraries/observability_kit';

const log = createLogger('order_checkout');
await withSpan('checkout.placeOrder', async (span) => {
  log.info('Order reservation started', { cartId });
});
```

## Non-Functional Requirements
- Log serialization overhead must stay below 0.3ms p99 per event.
- Built-in PII scrubber is mandatory and cannot be disabled in production builds.
