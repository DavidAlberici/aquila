# Work Order: Multi-Warehouse Low-Stock Alert Thresholds

## Queue Metadata
- **ID:** `2026-12-01-01-warehouse-low-stock-thresholds`
- **Created By:** `aquila-cto`
- **Target Slices:** `inventory_ledger, product_catalog`
- **Target Libraries:** `none`
- **Depends On:** `none`
- **Resume Branch:** `cteo/2026-12-01-01-warehouse-low-stock-thresholds`

## 1. Objective & Context
Add configurable per-warehouse low-stock threshold alerts inside `inventory_ledger` and surface a "Low Stock" badge on `product_catalog` PDP pages, advancing the `real-time-stock` purpose.

## 2. Target Slice / Library Specifications
- Add `low_stock_threshold` column (default `5`) to `inven_stock_levels` (migration-gated — pre-approved in log below).
- Extend `getAvailableStock` response with `isLowStock: boolean`.

## 4. Human Decisions / Approvals Log
- `2026-12-01: Approved additive column migration on inven_stock_levels.`

## 5. Execution Receipt (Filled by CTEO)
- Claimed by `aquila-cteo`; running migration & vitest suite in `<repo-cteo>`.
