---
capability: manage_supply_orchestrator_console
title: "SupplyOrchestrator Console & Overview"
slice: supply_orchestrator
summary: "Implements supplyorchestrator console & overview inside supply_orchestrator with strict tenant isolation and idempotent contracts."
purposes:
  - create-purchase-orders
exports: [SupplyOrchestratorPage, getSupplyOrchestratorSummary]
calls: 
  - slice: purchase_orders
    symbols: [runPurchaseOrders, getPurchaseOrdersStatus]
  - slice: warehouse_wms
    symbols: [runWarehouseWms, getWarehouseWmsStatus]
  - slice: carrier_dispatch
    symbols: [runCarrierDispatch, getCarrierDispatchStatus]
  - slice: tenant_control
    symbols: [verifyTenantControlState]
  - slice: billing_engine
    symbols: [executeBillingEngineAction]
---

# Capability: SupplyOrchestrator Console & Overview

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/supply-chain` and exports `SupplyOrchestratorPage`, `getSupplyOrchestratorSummary`.
