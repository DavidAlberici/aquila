---
capability: audit_report_scheduler_metrics
title: "Inspect ReportScheduler Telemetry"
slice: report_scheduler
summary: "Implements inspect reportscheduler telemetry inside report_scheduler with strict tenant isolation and idempotent contracts."
purposes:
  - schedule-pdf-digests
exports: [getReportSchedulerMetrics]
calls: []
---

# Capability: Inspect ReportScheduler Telemetry

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `getReportSchedulerMetrics` via `aquila-slices/report_scheduler/index.ts`.
