---
capability: quote_and_dispatch_parcels
title: "Quote Carrier Rates, Dispatch & Track Parcels"
slice: shipping_fulfillment
summary: "Computes multi-carrier shipping options for checkout, creates warehouse fulfillment jobs, and renders the public shipment tracking page."
purposes:
  - dispatch-shipments
exports: [quoteShippingRates, enqueueShipmentOrder, ShipmentTrackerPage]
calls:
  - slice: customer_notifications
    symbols: [sendTransactionalEmail, sendSmsAlert]
---

# Capability: Quote Carrier Rates, Dispatch & Track Parcels

## Flow & Payloads
- `quoteShippingRates({ destinationPostalCode, countryCode, weightGrams, subtotalMinor })` -> `ShippingRateOption[]`.
- `enqueueShipmentOrder({ orderId, address, selectedRateId, items })` persists `shipp_shipments` (`queued`) and triggers warehouse label generation.
- Carrier webhook updates to `in_transit` or `delivered` invoke `customer_notifications.sendTransactionalEmail` and optional `sendSmsAlert`.

## Rules & Edge Cases
- Automatically falls back to deterministic zone-based rate tables if live carrier quoting exceeds 350ms.

## Interface & Host Glue
- `ShipmentTrackerPage` is mounted at `/shipments/:trackingCode`.
- `quoteShippingRates` and `enqueueShipmentOrder` are called by sibling `order_checkout`.
