---
slice: carrier_dispatch
summary: "Active CTEO plan lock awaiting human review for carrier_dispatch."
parent: supply_orchestrator
children: [customs_manifests]
calls: []
libraries: [sql_pool, event_bus, pdf_renderer]
db_prefix: carri_
policy:
  preset: plan-gated
  instructions: []
---

# Aquila Slice Plan: `carrier_dispatch`

## Domain & Intent
Locked by CTEO pending human approval in `human-in-the-loop/`.
