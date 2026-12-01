---
slice: forecast_models
summary: "Active CTEO plan lock awaiting human review for forecast_models."
parent: analytics_hub
children: [feature_store]
calls: []
libraries: [sql_pool, telemetry_core, chart_engine]
db_prefix: forcs_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice Plan: `forecast_models`

## Domain & Intent
Locked by CTEO pending human approval in `human-in-the-loop/`.
