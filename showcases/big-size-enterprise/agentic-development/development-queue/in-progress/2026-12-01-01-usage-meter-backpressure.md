# Work Order: Add Backpressure Controls to Meter Ingestion

## Queue Metadata
- **ID:** `2026-12-01-01-usage-meter-backpressure`
- **Created By:** `aquila-cto`
- **Target Slices:** `meter_ingestion, rating_calculator`
- **Target Libraries:** `cache_redis`
- **Depends On:** `none`
- **Resume Branch:** `none`

## 1. Objective & Context
Introduce Redis token-bucket backpressure on bursty tenant usage ingestion.

## 5. Execution Receipt (Filled by CTEO)
- Status: `in-progress`.
