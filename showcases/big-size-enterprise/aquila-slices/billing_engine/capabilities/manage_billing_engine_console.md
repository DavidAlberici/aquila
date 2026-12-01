---
capability: manage_billing_engine_console
title: "BillingEngine Console & Overview"
slice: billing_engine
summary: "Implements billingengine console & overview inside billing_engine with strict tenant isolation and idempotent contracts."
purposes:
  - ingest-usage-events
exports: [BillingEnginePage, getBillingEngineSummary]
calls: 
  - slice: meter_ingestion
    symbols: [runMeterIngestion, getMeterIngestionStatus]
  - slice: subscription_plans
    symbols: [runSubscriptionPlans, getSubscriptionPlansStatus]
  - slice: invoice_generator
    symbols: [runInvoiceGenerator, getInvoiceGeneratorStatus]
  - slice: tenant_control
    symbols: [verifyTenantControlState]
---

# Capability: BillingEngine Console & Overview

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/billing` and exports `BillingEnginePage`, `getBillingEngineSummary`.
