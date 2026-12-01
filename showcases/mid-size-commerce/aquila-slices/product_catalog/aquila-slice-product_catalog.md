---
slice: product_catalog
summary: "Root storefront catalog domain owning product definitions, SKUs, media galleries, base pricing, and coordinating inventory and search children."
parent: null
children: [inventory_ledger, search_discovery]
calls:
  - slice: inventory_ledger
    symbols: [getAvailableStock, reserveStockBatch]
  - slice: search_discovery
    symbols: [queryCatalogSearch, indexProductDocument]
libraries: [postgres_client, ui_primitives, money_math, observability_kit]
db_prefix: catal_
policy:
  preset: fully-automated
  instructions:
    - "All SKU price updates must preserve historical minor-unit integers and re-index search documents asynchronously."
---

# Aquila Slice: `product_catalog`

## Domain & Intent
Manages the canonical product catalog (`catal_products`, `catal_variants`) for NovaCart. Renders storefront browsing pages (`/catalog`, `/catalog/:sku`) while delegating live stock reservations to `inventory_ledger` and instant faceted filtering to `search_discovery`.

## Capabilities
- **View Product Catalog** (`capabilities/view_product_catalog.md`) — Storefront catalog grid, product detail page, and read-only product snapshot API.
- **Sync Catalog Availability** (`capabilities/sync_catalog_availability.md`) — Coordinates order stock reservation and search index publishing on catalog mutations.
- *(Delegated to child slice `inventory_ledger`)* — Warehouse stock ledger and atomic reservations.
- *(Delegated to child slice `search_discovery`)* — Full-text faceted search index and filter bar UI.

## Database
### `catal_products`
- `id` (uuid): Primary key
- `slug` (text): Unique URL-safe product slug
- `title` (text): Localized product title
- `category_slug` (text): Primary merchandising category
- `status` (text): `draft` | `published` | `archived`
- `updated_at` (timestamptz): Last modification timestamp

### `catal_variants`
- `id` (uuid): Primary key
- `product_id` (uuid): References `catal_products.id`
- `sku` (text): Unique stock-keeping unit code
- `unit_price_minor` (integer): Base unit price in currency minor units
- `currency` (char(3)): ISO-4217 currency code
- `attributes_json` (jsonb): Variant dimensions (size, color, material)

## Non-Functional Requirements
- **Performance:** Catalog listing and PDP SSR responses must stay under `180ms` p95.
- **SEO:** Every published product generates canonical OpenGraph metadata and JSON-LD `Product` schema.
