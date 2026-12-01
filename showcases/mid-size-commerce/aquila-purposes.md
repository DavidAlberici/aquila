---
default_own_capabilities: false
purposes:
  - id: shopper-experience
    title: "Shopper Experience"
    summary: "Enable end customers to discover products, evaluate availability, and complete frictionless purchases across web and mobile."
    children:
      - id: catalog-discovery
        title: "Catalog Discovery & Availability"
        summary: "Help shoppers browse, search, and verify live stock levels before adding items to their basket."
        children:
          - id: browse-catalog
            title: "Browse & Inspect Products"
            summary: "Display structured product pages with variants, media, pricing, and technical attributes."
          - id: search-products
            title: "Instant Full-Text & Faceted Search"
            summary: "Let shoppers filter and rank products by keyword, category, price band, and in-stock status."
          - id: real-time-stock
            title: "Real-Time Inventory Visibility"
            summary: "Surface accurate warehouse stock counts and low-stock indicators to prevent overselling."
      - id: checkout-conversion
        title: "Cart, Promotions & Checkout"
        summary: "Guide shoppers from basket assembly through discount validation and confirmed order placement."
        own_capabilities: true
        children:
          - id: manage-cart
            title: "Persistent Shopping Cart"
            summary: "Maintain guest and authenticated baskets across sessions with automatic price refreshes."
          - id: apply-promotions
            title: "Coupons & Tiered Promotions"
            summary: "Evaluate discount codes, bundle deals, and loyalty thresholds deterministically at checkout."
          - id: place-order
            title: "Atomic Order Placement"
            summary: "Coordinate inventory reservation, payment authorization, and order confirmation in one flow."

  - id: revenue-operations
    title: "Revenue & Financial Operations"
    summary: "Guarantee accurate payment capture, tax-compliant invoicing, and auditable financial reconciliation."
    children:
      - id: payment-capture
        title: "Payment Authorization & Capture"
        summary: "Process credit cards, wallets, and refunds via tokenized PSP webhooks with idempotency."
      - id: automated-invoicing
        title: "Automated Tax Invoicing & Ledger"
        summary: "Generate immutable PDF invoices, credit notes, and accounting export feeds per settled order."

  - id: fulfillment-logistics
    title: "Fulfillment & Post-Purchase Logistics"
    summary: "Orchestrate warehouse picking, carrier label generation, and proactive delivery updates."
    children:
      - id: dispatch-shipments
        title: "Carrier Rates & Shipment Dispatch"
        summary: "Select optimal shipping carriers, print packing slips, and track parcel milestones."
      - id: customer-communications
        title: "Transactional Customer Notifications"
        summary: "Deliver timely email and SMS alerts for order confirmations, shipping updates, and refunds."

  - id: platform-security
    title: "Identity, Access & Governance"
    summary: "Protect shopper accounts and internal merchant consoles with least-privilege access control."
    children:
      - id: account-authentication
        title: "Account Authentication & Sessions"
        summary: "Provide secure passwordless/OIDC sign-in, MFA verification, and revocable JWT refresh tokens."
      - id: merchant-rbac
        title: "Merchant Team RBAC"
        summary: "Enforce granular role permissions for catalog editors, finance auditors, and fulfillment ops."
---

# Product Purposes

## Vision & Notes
**NovaCart** is a mid-size B2B/B2C commerce platform built on Aquila `0.4.2026113002`.

- **Shopper Experience** focuses on sub-200ms discovery and zero-oversell checkout.
- **Revenue & Financial Operations** enforces strict `locked` and `migration-gated` AI policies on payment and ledger boundaries.
- **Fulfillment & Logistics** isolates carrier API volatility behind `shipping_fulfillment`.
- **Identity, Access & Governance** centralizes authentication and merchant RBAC inside `identity_access` and its child slices.
