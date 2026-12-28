---
default_own_capabilities: false
actors:
  - shopper
  - merchant_ops
  - finance_auditor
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
            use_cases:
              - id: inspect-product-availability
                title: "Inspect Product Variants & Live Stock"
                actor: shopper
                summary: "Browse storefront product pages with variant pricing and real-time warehouse availability."
                acceptance:
                  - "Shopper sees formatted currency prices and variant options on every product detail view."
                  - "Out-of-stock variants clearly indicate unavailable status before adding to cart."
              - id: publish-catalog-updates
                title: "Publish Merchandising & Stock Updates"
                actor: merchant_ops
                summary: "Publish updated product descriptions, pricing, and availability changes to the storefront."
                acceptance:
                  - "Published product updates immediately refresh storefront search results."
          - id: search-products
            title: "Instant Full-Text & Faceted Search"
            summary: "Let shoppers filter and rank products by keyword, category, price band, and in-stock status."
            use_cases:
              - id: filter-products-by-facets
                title: "Search & Filter Catalog by Facets"
                actor: shopper
                summary: "Find matching products via typo-tolerant keyword queries, category facets, and price filters."
                acceptance:
                  - "Facet counts update alongside matching results in under 200ms."
                  - "Shopper can sort results by relevance or price band."
          - id: real-time-stock
            title: "Real-Time Inventory Visibility"
            summary: "Surface accurate warehouse stock counts and low-stock indicators to prevent overselling."
      - id: checkout-conversion
        title: "Cart, Promotions & Checkout"
        summary: "Guide shoppers from basket assembly through discount validation and confirmed order placement."
        children:
          - id: manage-cart
            title: "Persistent Shopping Cart"
            summary: "Maintain guest and authenticated baskets across sessions with automatic price refreshes."
            use_cases:
              - id: build-persistent-cart
                title: "Assemble Basket with Live Coupon Preview"
                actor: shopper
                summary: "Add or adjust basket items across sessions and preview estimated coupon savings in the mini-cart."
                acceptance:
                  - "Cart lines persist across page reloads for both guest and signed-in shoppers."
                  - "Entering a promo code in the mini-cart previews estimated discount savings."
          - id: apply-promotions
            title: "Coupons & Tiered Promotions"
            summary: "Evaluate discount codes, bundle deals, and loyalty thresholds deterministically at checkout."
            use_cases:
              - id: redeem-coupon-and-tier-discounts
                title: "Redeem Coupons & Loyalty Discounts"
                actor: shopper
                summary: "Apply eligible coupon codes and automatic spend-tier promotions to reduce order totals."
                acceptance:
                  - "Expired or minimum-spend-ineligible coupons return a clear explanation."
                  - "Eligible promotions allocate exact minor-unit discounts and free-shipping perks."
          - id: place-order
            title: "Atomic Order Placement"
            summary: "Coordinate inventory reservation, payment authorization, and order confirmation in one flow."
            use_cases:
              - id: complete-verified-checkout
                title: "Complete Verified Single-Page Checkout"
                actor: shopper
                summary: "Select shipping rates, apply final discounts, authorize payment, and confirm an order without overselling."
                acceptance:
                  - "Checkout cannot complete unless all basket SKUs have reservable stock."
                  - "Submitting checkout atomically reserves stock, authorizes payment, clears the cart, and shows order confirmation."

  - id: revenue-operations
    title: "Revenue & Financial Operations"
    summary: "Guarantee accurate payment capture, tax-compliant invoicing, and auditable financial reconciliation."
    children:
      - id: payment-capture
        title: "Payment Authorization & Capture"
        summary: "Process credit cards, wallets, and refunds via tokenized PSP webhooks with idempotency."
        use_cases:
          - id: settle-and-refund-payments
            title: "Manage Payment Settlement & Refunds"
            actor: shopper
            summary: "Authorize and settle order payments idempotently and view billing receipts or refund status."
            acceptance:
              - "Duplicate payment retries never double-charge the shopper."
              - "Partial or full refunds update customer billing history and trigger confirmation alerts."
      - id: automated-invoicing
        title: "Automated Tax Invoicing & Ledger"
        summary: "Generate immutable PDF invoices, credit notes, and accounting export feeds per settled order."
        use_cases:
          - id: reconcile-fiscal-invoices
            title: "Download Fiscal Invoices & Monthly ERP Feeds"
            actor: finance_auditor
            summary: "Audit gap-free tax invoices, linked credit notes, and monthly accounting CSV exports."
            acceptance:
              - "Every settled order generates an immutable sequential PDF invoice."
              - "Post-issuance adjustments produce a linked credit note without mutating prior invoices."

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
        use_cases:
          - id: govern-merchant-staff-roles
            title: "Assign & Enforce Merchant Staff Roles"
            actor: merchant_ops
            summary: "Grant or revoke least-privilege back-office roles while guaranteeing at least one organization owner remains."
            acceptance:
              - "Privileged console actions reject staff principals lacking the required role permission."
              - "Downgrading the last remaining organization owner is blocked."
---

# Product Purposes

## Vision & Notes
**NovaCart** is a mid-size B2B/B2C commerce platform built on Aquila `0.7.20261228`, showcasing three-altitude **Purposes -> Use Cases -> Capabilities** alongside Day-1 bare leaf purposes, with optional black-box personas verifying the Use Case acceptance criteria.

- **Shopper Experience** demonstrates cross-slice Use Cases (such as *Complete Verified Single-Page Checkout*) and shared capabilities across multiple user stories.
- **Revenue & Financial Operations** pairs `shopper` payment journeys with `finance_auditor` reconciliation stories.
- **Fulfillment & Logistics** keeps Day-1 bare leaf purposes (`dispatch-shipments`, `customer-communications`) to demonstrate progressive Use Case adoption.
- **Identity, Access & Governance** combines Day-1 authentication purposes with Use-Case-governed `merchant_ops` role governance.
