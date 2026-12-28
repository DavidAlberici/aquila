---
slice: carrier_dispatch
summary: "Active cteo plan lock awaiting human review for carrier_dispatch."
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
Locked by `aquila-cteo` pending human approval in `agentic-development/queues/human/pending/2026-11-30-01-ocean-freight-routing.md`.
