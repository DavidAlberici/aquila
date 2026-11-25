// @aquila-slice cto_slice_map

import type { ConnectionTier, SliceNode } from '../../aquila-libraries/aquila_schema/index.js';

export interface RelativeEdgeInput {
  id: string;
  weight: number;
}

export interface AggregatedSliceEdge {
  id: string;
  source: string;
  target: string;
  sliceA: string;
  sliceB: string;
  aToBSymbols: string[];
  bToASymbols: string[];
  hasAToB: boolean;
  hasBToA: boolean;
  direction: '→' | '←' | '↔';
  weight: number;
  tier: ConnectionTier;
}

export const TIER_VISUAL_STYLES: Record<
  ConnectionTier,
  { strokeWidth: number; stroke: string }
> = {
  1: { strokeWidth: 1.5, stroke: '#94a3b8' },
  2: { strokeWidth: 3, stroke: '#6366f1' },
  3: { strokeWidth: 5, stroke: '#4338ca' },
};

/**
 * Classifies edge weights into relativistic 3-tier buckets (`1`, `2`, `3`)
 * across the visible slice graph.
 */
export function computeRelativeEdgeTiers(
  edges: RelativeEdgeInput[],
): Record<string, ConnectionTier> {
  if (edges.length === 0) {
    return {};
  }

  let wMin = Infinity;
  let wMax = -Infinity;
  for (const edge of edges) {
    if (edge.weight < wMin) wMin = edge.weight;
    if (edge.weight > wMax) wMax = edge.weight;
  }

  const result: Record<string, ConnectionTier> = {};
  if (wMax === wMin) {
    for (const edge of edges) {
      result[edge.id] = 1;
    }
    return result;
  }

  const span = wMax - wMin;
  const tier1Upper = wMin + span / 3;
  const tier2Upper = wMin + (2 * span) / 3;

  for (const edge of edges) {
    if (edge.weight <= tier1Upper) {
      result[edge.id] = 1;
    } else if (edge.weight <= tier2Upper) {
      result[edge.id] = 2;
    } else {
      result[edge.id] = 3;
    }
  }

  return result;
}

function appendUniqueSymbols(target: string[], symbols: string[]): void {
  for (const symbol of symbols) {
    if (!target.includes(symbol)) {
      target.push(symbol);
    }
  }
}

/**
 * Aggregates declared `calls` between visible slices into one edge per slice pair
 * and assigns relativistic connection tiers.
 */
export function buildAggregatedSliceEdges(
  visibleSlices: SliceNode[],
): AggregatedSliceEdge[] {
  const visibleSet = new Set(visibleSlices.map((s) => s.slice));
  const pairs = new Map<
    string,
    {
      id: string;
      sliceA: string;
      sliceB: string;
      aToBSymbols: string[];
      bToASymbols: string[];
      hasAToB: boolean;
      hasBToA: boolean;
    }
  >();

  for (const slice of visibleSlices) {
    for (const call of slice.calls) {
      if (call.slice === slice.slice || !visibleSet.has(call.slice)) {
        continue;
      }

      const [sliceA, sliceB] =
        slice.slice < call.slice
          ? [slice.slice, call.slice]
          : [call.slice, slice.slice];
      const id = `${sliceA}__${sliceB}`;

      let pair = pairs.get(id);
      if (!pair) {
        pair = {
          id,
          sliceA,
          sliceB,
          aToBSymbols: [],
          bToASymbols: [],
          hasAToB: false,
          hasBToA: false,
        };
        pairs.set(id, pair);
      }

      if (slice.slice === sliceA) {
        pair.hasAToB = true;
        appendUniqueSymbols(pair.aToBSymbols, call.symbols);
      } else {
        pair.hasBToA = true;
        appendUniqueSymbols(pair.bToASymbols, call.symbols);
      }
    }
  }

  const rawEdges = Array.from(pairs.values()).map((pair) => {
    const aWeight = pair.hasAToB ? Math.max(1, pair.aToBSymbols.length) : 0;
    const bWeight = pair.hasBToA ? Math.max(1, pair.bToASymbols.length) : 0;
    const weight = aWeight + bWeight;

    let direction: '→' | '←' | '↔' = '→';
    let source = pair.sliceA;
    let target = pair.sliceB;

    if (pair.hasAToB && pair.hasBToA) {
      direction = '↔';
    } else if (pair.hasBToA) {
      direction = '←';
      source = pair.sliceB;
      target = pair.sliceA;
    }

    return {
      ...pair,
      source,
      target,
      direction,
      weight,
    };
  });

  const tiers = computeRelativeEdgeTiers(
    rawEdges.map((edge) => ({ id: edge.id, weight: edge.weight })),
  );

  return rawEdges.map((edge) => ({
    ...edge,
    tier: tiers[edge.id] ?? 1,
  }));
}
