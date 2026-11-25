// @aquila-slice cto_slice_map

import type {
  LayoutPositions,
  NodePosition,
  SliceNode,
} from '../../aquila-libraries/aquila_schema/index.js';

export interface VisibleScopeResult {
  visibleSlices: SliceNode[];
  parentSlice: SliceNode | null;
  effectiveParent: string | null;
}

export function getScopeKey(zoomedParent: string | null): string {
  return zoomedParent === null ? 'root' : `parent:${zoomedParent}`;
}

export function getVisibleSlices(
  slices: SliceNode[],
  zoomedParent: string | null,
): VisibleScopeResult {
  if (zoomedParent === null) {
    return {
      visibleSlices: slices.filter((s) => s.parent === null),
      parentSlice: null,
      effectiveParent: null,
    };
  }

  const parentSlice = slices.find((s) => s.slice === zoomedParent) ?? null;
  if (!parentSlice) {
    return {
      visibleSlices: slices.filter((s) => s.parent === null),
      parentSlice: null,
      effectiveParent: null,
    };
  }

  const directChildren = slices.filter((s) => s.parent === parentSlice.slice);
  return {
    visibleSlices: [parentSlice, ...directChildren],
    parentSlice,
    effectiveParent: parentSlice.slice,
  };
}

export function buildBreadcrumbChain(
  slices: SliceNode[],
  zoomedParent: string | null,
): SliceNode[] {
  if (!zoomedParent) {
    return [];
  }

  const byName = new Map(slices.map((s) => [s.slice, s]));
  const chain: SliceNode[] = [];
  const visited = new Set<string>();

  let currentName: string | null = zoomedParent;
  while (currentName && !visited.has(currentName)) {
    visited.add(currentName);
    const slice = byName.get(currentName);
    if (!slice) {
      break;
    }
    chain.unshift(slice);
    currentName = slice.parent;
  }

  return chain;
}

export function computeAutoLayoutPositions(
  visibleSlices: SliceNode[],
  effectiveParent: string | null,
): Record<string, NodePosition> {
  if (visibleSlices.length === 0) {
    return {};
  }

  const positions: Record<string, NodePosition> = {};

  if (effectiveParent !== null) {
    const children = visibleSlices.filter((s) => s.slice !== effectiveParent);
    const cols = Math.max(1, Math.min(4, children.length || 1));
    const xGap = 250;
    const yGap = 130;
    const startX = 80;
    const childStartY = 230;
    const totalRowWidth = (cols - 1) * xGap;

    positions[effectiveParent] = {
      x: startX + totalRowWidth / 2,
      y: 60,
    };

    children.forEach((child, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      positions[child.slice] = {
        x: startX + col * xGap,
        y: childStartY + row * yGap,
      };
    });

    return positions;
  }

  const cols = Math.max(
    1,
    Math.min(4, Math.ceil(Math.sqrt(visibleSlices.length))),
  );
  const xGap = 260;
  const yGap = 140;
  const startX = 80;
  const startY = 80;

  visibleSlices.forEach((slice, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    positions[slice.slice] = {
      x: startX + col * xGap,
      y: startY + row * yGap,
    };
  });

  return positions;
}

export function resolveScopePositions(
  visibleSlices: SliceNode[],
  effectiveParent: string | null,
  layoutPositions: LayoutPositions,
): Record<string, NodePosition> {
  const scopeKey = getScopeKey(effectiveParent);
  const saved = layoutPositions[scopeKey] ?? {};
  const auto = computeAutoLayoutPositions(visibleSlices, effectiveParent);
  const resolved: Record<string, NodePosition> = {};

  for (const slice of visibleSlices) {
    const pos = saved[slice.slice];
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
      resolved[slice.slice] = { x: pos.x, y: pos.y };
    } else {
      resolved[slice.slice] = auto[slice.slice] ?? { x: 80, y: 80 };
    }
  }

  return resolved;
}
