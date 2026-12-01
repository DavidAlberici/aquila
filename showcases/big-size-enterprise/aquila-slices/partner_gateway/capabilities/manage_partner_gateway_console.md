---
capability: manage_partner_gateway_console
title: "PartnerGateway Console & Overview"
slice: partner_gateway
summary: "Implements partnergateway console & overview inside partner_gateway with strict tenant isolation and idempotent contracts."
purposes:
  - deliver-signed-webhooks
exports: [PartnerGatewayPage, getPartnerGatewaySummary]
calls: 
  - slice: webhook_dispatcher
    symbols: [runWebhookDispatcher, getWebhookDispatcherStatus]
  - slice: marketplace_listings
    symbols: [runMarketplaceListings, getMarketplaceListingsStatus]
  - slice: sandbox_simulator
    symbols: [runSandboxSimulator, getSandboxSimulatorStatus]
  - slice: tenant_control
    symbols: [verifyTenantControlState]
  - slice: analytics_hub
    symbols: [getAnalyticsHubSummary]
---

# Capability: PartnerGateway Console & Overview

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/partners` and exports `PartnerGatewayPage`, `getPartnerGatewaySummary`.
