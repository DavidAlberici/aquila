---
library: pdf_renderer
summary: "Headless archival PDF generator for invoices, compliance certificates, and manifests."
scope: backend
libraries: [telemetry_core]
exports: [renderHtmlToPdf, mergePdfStreams]
policy:
  preset: fully-automated
  instructions: []
---

# Aquila Library: `pdf_renderer`

## Purpose
Headless archival PDF generator for invoices, compliance certificates, and manifests.

## Exposed API & Usage
Exports: `renderHtmlToPdf`, `mergePdfStreams`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.
