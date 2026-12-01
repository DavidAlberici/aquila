---
capability: execute_report_scheduler
title: "Schedule Automated PDF Digests"
slice: report_scheduler
summary: "Implements schedule automated pdf digests inside report_scheduler with strict tenant isolation and idempotent contracts."
purposes:
  - schedule-pdf-digests
exports: [executeReportScheduler, queryReportScheduler]
calls: []
---

# Capability: Schedule Automated PDF Digests

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Exports `executeReportScheduler`, `queryReportScheduler` via `aquila-slices/report_scheduler/index.ts`.
