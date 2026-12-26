---
capability: process_payment_intents
title: "Authorize, Capture & Refund Payment Intents"
slice: billing_payments
summary: "Coordinates tokenized PSP authorizations, settled captures, partial/full refunds, invoice triggering, and the customer billing portal UI."
use_cases:
  - settle-and-refund-payments
  - complete-verified-checkout
exports: [authorizePaymentIntent, capturePaymentIntent, refundPayment, BillingPortalPage]
calls:
  - slice: invoice_ledger
    symbols: [issueOrderInvoice]
  - slice: customer_notifications
    symbols: [sendTransactionalEmail]
---

# Capability: Authorize, Capture & Refund Payment Intents

## Flow & Payloads
1. `authorizePaymentIntent({ orderId, amountMinor, currency, paymentMethodToken, idempotencyKey })` creates a `paymt_intents` row and calls PSP API.
2. When capture succeeds (`capturePaymentIntent` or settled webhook), calls `invoice_ledger.issueOrderInvoice` to mint the immutable tax invoice.
3. `refundPayment({ orderId, amountMinor, reason })` issues PSP refund and notifies customer via `customer_notifications.sendTransactionalEmail`.

## Rules & Edge Cases
- Rejects partial refunds exceeding `captured_amount - refunded_amount`.
- Verifies HMAC webhook signatures before parsing JSON payloads.

## Interface & Host Glue
- `BillingPortalPage` is mounted at `/billing/invoices`.
- `authorizePaymentIntent` is called by sibling `order_checkout`.
