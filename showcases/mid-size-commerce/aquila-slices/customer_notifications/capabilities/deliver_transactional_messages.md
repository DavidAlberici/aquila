---
capability: deliver_transactional_messages
title: "Deliver Transactional Email & SMS Alerts"
slice: customer_notifications
summary: "Renders localized email/SMS templates, enforces SMS opt-in preferences, records delivery receipts, and provides the preferences UI."
purposes:
  - customer-communications
exports: [sendTransactionalEmail, sendSmsAlert, NotificationPreferencesPage]
calls: []
---

# Capability: Deliver Transactional Email & SMS Alerts

## Flow & Payloads
- `sendTransactionalEmail({ toEmail, templateSlug, variables, idempotencyKey })` renders localized HTML/text and enqueues delivery.
- `sendSmsAlert({ userId, toPhone, templateSlug, variables })` checks `notif_preferences.sms_delivery_alerts` before invoking Twilio.

## Rules & Edge Cases
- Deduplicates identical `idempotencyKey` messages within a 24-hour window so webhook retries never spam shoppers.

## Interface & Host Glue
- `NotificationPreferencesPage` is mounted at `/settings/notifications`.
- Consumed by sibling root slices (`identity_access`, `order_checkout`, `billing_payments`, `shipping_fulfillment`).
