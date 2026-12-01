---
library: chart_engine
summary: "SVG/Canvas interactive charting primitives for operational and financial dashboards."
scope: frontend
libraries: [design_system]
exports: [TimeSeriesChart, HeatmapChart, KpiSparkline]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `chart_engine`

## Purpose
SVG/Canvas interactive charting primitives for operational and financial dashboards.

## Exposed API & Usage
Exports: `TimeSeriesChart`, `HeatmapChart`, `KpiSparkline`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
