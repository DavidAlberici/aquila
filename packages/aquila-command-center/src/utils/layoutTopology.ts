import type { AquilaModel } from '../types/aquila';

export type TopologyNodeKind = 'host' | 'entry' | 'stage' | 'domain' | 'foundation' | 'library';

export interface LayoutNode {
  id: string;
  label: string;
  badge: string;
  subBadge: string;
  kind: TopologyNodeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  calls: string[];
  libs: string[];
  parent: string | null;
  activePlan: boolean;
}

export interface LayoutEdge {
  key: string;
  from: string;
  to: string;
  type: 'call' | 'lib' | 'host' | 'child';
  symbols: string[];
}

export interface TopologyLayout {
  width: number;
  height: number;
  librarySeparatorY: number | null;
  nodes: LayoutNode[];
  edges: LayoutEdge[];
}

/**
 * Generic DAG / architectural-tier layout engine for any Aquila v0.2 repository.
 * Classifies slices purely by call-graph topology (in-degree, dependency depth,
 * and stateless vs stateful persistence) with zero project-specific hardcoding.
 */
export function computeTopologyLayout(model: AquilaModel, includeHostGlue: boolean): TopologyLayout {
  const width = 960;
  const marginX = 18;
  const usableWidth = width - marginX * 2;
  const nodeHeight = 52;
  const rowGap = 32;

  const sliceMap = new Map(model.slices.map((s) => [s.slice, s]));
  const callerCount = new Map<string, number>();
  for (const s of model.slices) callerCount.set(s.slice, 0);
  for (const s of model.slices) {
    for (const c of s.calls) {
      if (sliceMap.has(c.slice)) {
        callerCount.set(c.slice, (callerCount.get(c.slice) ?? 0) + 1);
      }
    }
  }

  // Memoized longest acyclic call-depth (0 = calls nothing)
  const depthMemo = new Map<string, number>();
  const visiting = new Set<string>();
  function getDepth(name: string): number {
    if (depthMemo.has(name)) return depthMemo.get(name)!;
    if (visiting.has(name)) return 1;
    visiting.add(name);
    const s = sliceMap.get(name);
    let maxChild = -1;
    if (s) {
      for (const c of s.calls) {
        if (sliceMap.has(c.slice)) {
          maxChild = Math.max(maxChild, getDepth(c.slice));
        }
      }
    }
    visiting.delete(name);
    const res = maxChild + 1;
    depthMemo.set(name, res);
    return res;
  }

  for (const s of model.slices) getDepth(s.slice);

  // Partition slices into clean architectural tiers:
  // - Foundation: depth <= 1 and called by >= 1 other slice (or 0 calls)
  // - Entry / Hub: if repo has >= 6 slices, top entry consumers (inDegree == 0 & depth >= 2)
  //                plus high-fanout catalog hubs called by entry slices
  // - Core / Orchestration: everything in between (stages & core workflows)
  const foundationSlices = model.slices.filter((s) => {
    const d = getDepth(s.slice);
    return d <= 1 && s.calls.length <= 1;
  });
  const foundationSet = new Set(foundationSlices.map((s) => s.slice));

  const remaining = model.slices.filter((s) => !foundationSet.has(s.slice));
  const topEntrySlices: typeof model.slices = [];

  if (model.slices.length >= 6) {
    // Pure leaf consumers (0 slice callers) with non-trivial depth
    const pureConsumers = remaining.filter((s) => (callerCount.get(s.slice) ?? 0) === 0 && s.db_prefix !== null);
    for (const pc of pureConsumers) {
      topEntrySlices.push(pc);
    }
    // Also promote primary catalog hubs directly called by pureConsumers that also have high fan-out (>= 4 calls)
    for (const pc of pureConsumers) {
      for (const call of pc.calls) {
        const target = sliceMap.get(call.slice);
        if (
          target &&
          !foundationSet.has(target.slice) &&
          !topEntrySlices.includes(target) &&
          target.calls.length >= 5 &&
          target.db_prefix !== null
        ) {
          topEntrySlices.push(target);
        }
      }
    }
  }

  const topEntrySet = new Set(topEntrySlices.map((s) => s.slice));
  const middleSlices = remaining.filter((s) => !topEntrySet.has(s.slice));

  // Sort slices cleanly within each row for minimal edge crossings
  foundationSlices.sort((a, b) => a.calls.length - b.calls.length || a.slice.localeCompare(b.slice));
  middleSlices.sort((a, b) => {
    // Stateful core resources left, stateless stages middle, stateful consoles right
    const score = (x: (typeof middleSlices)[number]) => {
      if (x.db_prefix && (callerCount.get(x.slice) ?? 0) >= 2) return 0;
      if (!x.db_prefix) return 1;
      return 2;
    };
    return score(a) - score(b) || a.slice.localeCompare(b.slice);
  });
  topEntrySlices.sort((a, b) => (callerCount.get(b.slice) ?? 0) - (callerCount.get(a.slice) ?? 0));

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];

  function placeRow(items: Omit<LayoutNode, 'x' | 'y' | 'w' | 'h'>[], startY: number, maxCols = 4): number {
    if (items.length === 0) return startY;
    let curY = startY;
    for (let idx = 0; idx < items.length; idx += maxCols) {
      const chunk = items.slice(idx, idx + maxCols);
      const gap = 14;
      const totalGap = gap * (chunk.length - 1);
      const itemW = Math.min(290, Math.floor((usableWidth - totalGap) / chunk.length));
      const rowTotalW = itemW * chunk.length + totalGap;
      const offsetX = marginX + Math.floor((usableWidth - rowTotalW) / 2);

      chunk.forEach((item, colIdx) => {
        nodes.push({
          ...item,
          x: offsetX + colIdx * (itemW + gap),
          y: curY,
          w: itemW,
          h: nodeHeight,
        });
      });
      curY += nodeHeight + rowGap;
    }
    return curY;
  }

  let currentY = 18;

  // Row 0: Host Glue + Top Entry Slices
  const row0Items: Omit<LayoutNode, 'x' | 'y' | 'w' | 'h'>[] = [];
  if (includeHostGlue && model.hostGlue) {
    row0Items.push({
      id: '__host_shell__',
      label: 'Host Shell & Glue',
      badge: `${model.hostGlue.routes.length} routes`,
      subBadge: model.hostGlue.appFilePath.split('/').slice(-2).join('/'),
      kind: 'host',
      calls: model.hostGlue.mountedSlices,
      libs: [],
      parent: null,
      activePlan: false,
    });
  }
  for (const s of topEntrySlices) {
    row0Items.push({
      id: s.slice,
      label: s.slice,
      badge: s.db_prefix ? `db: ${s.db_prefix}` : 'stateless',
      subBadge: s.routes[0] || `${s.capabilities.length} cap`,
      kind: 'entry',
      calls: s.calls.map((c) => c.slice),
      libs: s.libraries,
      parent: s.parent,
      activePlan: s.activePlan,
    });
  }
  if (row0Items.length > 0) {
    currentY = placeRow(row0Items, currentY, 4);
  }

  // Middle Row(s): Core & Stage Slices
  const middleItems: Omit<LayoutNode, 'x' | 'y' | 'w' | 'h'>[] = middleSlices.map((s) => ({
    id: s.slice,
    label: s.slice,
    badge: s.db_prefix ? `db: ${s.db_prefix}` : 'stateless',
    subBadge: s.routes[0] || `${s.capabilities.length} cap`,
    kind: s.db_prefix === null ? 'stage' : 'domain',
    calls: s.calls.map((c) => c.slice),
    libs: s.libraries,
    parent: s.parent,
    activePlan: s.activePlan,
  }));
  if (middleItems.length > 0) {
    currentY = placeRow(middleItems, currentY, 4);
  }

  // Foundation Row(s)
  const foundationItems: Omit<LayoutNode, 'x' | 'y' | 'w' | 'h'>[] = foundationSlices.map((s) => ({
    id: s.slice,
    label: s.slice,
    badge: s.db_prefix ? `db: ${s.db_prefix}` : 'stateless',
    subBadge: s.routes[0] || `${s.dbTables.length} tbl`,
    kind: 'foundation',
    calls: s.calls.map((c) => c.slice),
    libs: s.libraries,
    parent: s.parent,
    activePlan: s.activePlan,
  }));
  if (foundationItems.length > 0) {
    currentY = placeRow(foundationItems, currentY, 4);
  }

  // Horizontal Libraries Row
  let librarySeparatorY: number | null = null;
  if (model.libraries.length > 0) {
    librarySeparatorY = currentY - 12;
    currentY += 16;
    const sortedLibs = [...model.libraries].sort((a, b) => b.libraries.length - a.libraries.length || a.library.localeCompare(b.library));
    const libItems: Omit<LayoutNode, 'x' | 'y' | 'w' | 'h'>[] = sortedLibs.map((l) => ({
      id: `lib:${l.library}`,
      label: l.library,
      badge: `lib · ${l.scope}`,
      subBadge: `${l.exports.length} exports`,
      kind: 'library',
      calls: [],
      libs: l.libraries.map((dep) => `lib:${dep}`),
      parent: null,
      activePlan: l.activePlan,
    }));
    currentY = placeRow(libItems, currentY, 4);
  }

  // Build edges
  if (includeHostGlue && model.hostGlue) {
    for (const target of model.hostGlue.mountedSlices) {
      edges.push({
        key: `host->__host_shell__->${target}`,
        from: '__host_shell__',
        to: target,
        type: 'host',
        symbols: [],
      });
    }
  }

  for (const s of model.slices) {
    if (s.parent && sliceMap.has(s.parent)) {
      edges.push({
        key: `child->${s.parent}->${s.slice}`,
        from: s.parent,
        to: s.slice,
        type: 'child',
        symbols: [],
      });
    }
    for (const c of s.calls) {
      if (sliceMap.has(c.slice)) {
        edges.push({
          key: `call->${s.slice}->${c.slice}`,
          from: s.slice,
          to: c.slice,
          type: 'call',
          symbols: c.symbols,
        });
      }
    }
    for (const lib of s.libraries) {
      edges.push({
        key: `lib->${s.slice}->lib:${lib}`,
        from: s.slice,
        to: `lib:${lib}`,
        type: 'lib',
        symbols: [],
      });
    }
  }

  for (const l of model.libraries) {
    for (const dep of l.libraries) {
      edges.push({
        key: `lib->lib:${l.library}->lib:${dep}`,
        from: `lib:${l.library}`,
        to: `lib:${dep}`,
        type: 'lib',
        symbols: [],
      });
    }
  }

  return {
    width,
    height: Math.max(320, currentY - rowGap + 20),
    librarySeparatorY,
    nodes,
    edges,
  };
}
