---
slice: customer_notifications
summary: "Root messaging slice managing transactional email/SMS delivery, template rendering, channel opt-in preferences, and delivery logs."
parent: null
children: []
calls: []
libraries: [postgres_client, observability_kit, ui_primitives]
db_prefix: notif_
policy:
  preset: fully-automated
  instructions:
    - "Transactional order/security emails bypass marketing opt-out, while SMS delivery alerts strictly honor opt-in preferences."
---

# Aquila Slice: `customer_notifications`

## Domain & Intent
Centralizes transactional email (Postmark/SES) and SMS (Twilio) dispatch with retry queues and customer channel preferences (`notif_preferences`, `notif_deliveries`), keeping external messaging SDKs out of domain slices.

## Capabilities
- **Deliver Transactional Messages** (`capabilities/deliver_transactional_messages.md`) — Sends templated emails/SMS and renders the notification preferences page.

## Database
### `notif_preferences`
- `user_id` (uuid): Primary key
- `sms_delivery_alerts` (boolean): Opt-in flag for parcel SMS alerts
- `locale` (text): Preferred template language (e.g. `en-US`, `es-ES`)
- `updated_at` (timestamptz): Last preference update

### `notif_deliveries`
- `id` (uuid): Primary key
- `recipient_hash` (text): SHA-256 hash of recipient email/phone for audit without raw PII retention
- `channel` (text): `email` | `sms`
- `template_slug` (text): Rendered template identifier
- `status` (text): `queued` | `sent` | `bounced` | `failed`
- `sent_at` (timestamptz): Provider acceptance timestamp

## Non-Functional Requirements
- **Deliverability:** Exponential backoff retries (up to 5 attempts over 15 minutes) for transient provider 5xx responses.
- **Privacy:** Raw recipient addresses are scrubbed from delivery logs after 30 days.
