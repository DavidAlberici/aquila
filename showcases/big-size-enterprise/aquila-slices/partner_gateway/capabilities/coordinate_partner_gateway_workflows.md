---
capability: coordinate_partner_gateway_workflows
title: "Coordinate PartnerGateway Workflows"
slice: partner_gateway
summary: "Implements coordinate partnergateway workflows inside partner_gateway with strict tenant isolation and idempotent contracts."
purposes:
  - publish-partner-apps
exports: [executePartnerGatewayAction, verifyPartnerGatewayState]
calls: []
---

# Capability: Coordinate PartnerGateway Workflows

## Flow & Payloads
Validates tenant context, processes typed DTO payloads, persists state transitions, and returns deterministic response envelopes.

## Rules & Edge Cases
- Rejects cross-tenant identifiers with `403 Forbidden`.
- Idempotent on client request IDs across retries.

## Interface & Host Glue
Mounted in host glue at `/partners/workflows` and exports `executePartnerGatewayAction`, `verifyPartnerGatewayState`.
