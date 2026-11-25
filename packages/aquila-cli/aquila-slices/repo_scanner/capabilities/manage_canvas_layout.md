---
capability: manage_canvas_layout
title: "Persist Canvas Layout Positions"
slice: repo_scanner
summary: "Reads and writes .aquila-layout.json in the target repository root to persist dragged slice card coordinates per canvas scope."
intentions:
  - navigate-architecture-and-governance
exports:
  - readLayoutPositions
  - writeLayoutPositions
calls: []
---

# Capability: Persist Canvas Layout Positions

## Flow & Payloads
1. `readLayoutPositions(repoRoot: string): LayoutPositions` reads `<repoRoot>/.aquila-layout.json`, validates shape (`scopeKey -> sliceName -> { x: finite number, y: finite number }`), and returns `{}` if missing or malformed.
2. `writeLayoutPositions(repoRoot: string, positions: LayoutPositions): void` sanitizes coordinates (finite rounded numbers) and atomically writes formatted JSON (`2`-space indent + trailing newline) to `<repoRoot>/.aquila-layout.json`.

## Rules & Edge Cases
- Never throw on missing or corrupt `.aquila-layout.json` during read; fall back safely to `{}`.
- Strip non-finite (`NaN`/`Infinity`) coordinates before writing.

## Interface & Host Glue
```ts
export function readLayoutPositions(repoRoot: string): LayoutPositions;
export function writeLayoutPositions(repoRoot: string, positions: LayoutPositions): void;
```
