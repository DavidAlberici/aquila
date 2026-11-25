// @aquila-slice cto_slice_map

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
  type Edge,
  type EdgeMouseHandler,
  type NodeChange,
  type NodeMouseHandler,
  type NodeTypes,
  type OnNodeDrag,
} from '@xyflow/react';
import type {
  AquilaModel,
  LayoutPositions,
  NodePosition,
  SliceNode,
} from '../../aquila-libraries/aquila_schema/index.js';
import { SliceInspectorPanel } from '../slice_inspector/index.js';
import {
  TIER_VISUAL_STYLES,
  buildAggregatedSliceEdges,
  type AggregatedSliceEdge,
} from './edgeWeights.js';
import {
  buildBreadcrumbChain,
  getScopeKey,
  getVisibleSlices,
  resolveScopePositions,
} from './layout.js';
import { SliceMapNode, type SliceFlowNode } from './SliceMapNode.js';

export interface CtoSliceMapProps {
  model: AquilaModel;
  layoutPositions: LayoutPositions;
  focusedSlice?: string | null;
  onLayoutChange?: (
    scopeKey: string,
    positions: Record<string, NodePosition>,
  ) => void;
  onOpenSliceWork?: (sliceName: string) => void;
}

interface ActionMenuState {
  sliceName: string;
  x: number;
  y: number;
}

interface EdgeTooltipState {
  edge: AggregatedSliceEdge;
  x: number;
  y: number;
  pinned: boolean;
}

const NODE_TYPES: NodeTypes = {
  sliceNode: SliceMapNode,
};

function buildFlowNodes(
  visibleSlices: SliceNode[],
  positions: Record<string, NodePosition>,
  effectiveParent: string | null,
  selectedSliceName: string | null,
  onOpenSliceWork?: (sliceName: string) => void,
): SliceFlowNode[] {
  return visibleSlices.map((slice) => ({
    id: slice.slice,
    type: 'sliceNode',
    position: positions[slice.slice] ?? { x: 80, y: 80 },
    selected: slice.slice === selectedSliceName,
    data: {
      slice,
      isParentAnchor: effectiveParent !== null && slice.slice === effectiveParent,
      isFocused: slice.slice === selectedSliceName,
      onOpenSliceWork,
    },
  }));
}

function getRelativeCoords(
  container: HTMLElement | null,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  if (!container) {
    return { x: 16, y: 16 };
  }
  const rect = container.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) {
    return { x: 24, y: 24 };
  }
  const x = Math.max(8, Math.min(rect.width - 180, clientX - rect.left));
  const y = Math.max(8, Math.min(rect.height - 120, clientY - rect.top));
  return { x, y };
}

function CtoSliceMapInner({
  model,
  layoutPositions,
  focusedSlice,
  onLayoutChange,
  onOpenSliceWork,
}: CtoSliceMapProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoomedParent, setZoomedParent] = useState<string | null>(null);
  const [selectedSliceName, setSelectedSliceName] = useState<string | null>(
    null,
  );
  const [inspectedSliceName, setInspectedSliceName] = useState<string | null>(
    null,
  );
  const [actionMenu, setActionMenu] = useState<ActionMenuState | null>(null);
  const [edgeTooltip, setEdgeTooltip] = useState<EdgeTooltipState | null>(null);

  const lastHandledFocusRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (focusedSlice === lastHandledFocusRef.current) {
      return;
    }

    if (!focusedSlice) {
      lastHandledFocusRef.current = focusedSlice;
      setSelectedSliceName(null);
      return;
    }

    const target = model.slices.find((s) => s.slice === focusedSlice);
    if (!target) {
      return;
    }

    lastHandledFocusRef.current = focusedSlice;
    setZoomedParent(target.parent ?? null);
    setSelectedSliceName(target.slice);
    setActionMenu(null);
    setEdgeTooltip(null);
  }, [focusedSlice, model.slices]);

  const { visibleSlices, effectiveParent } = useMemo(
    () => getVisibleSlices(model.slices, zoomedParent),
    [model.slices, zoomedParent],
  );

  const scopeKey = getScopeKey(effectiveParent);

  const breadcrumbs = useMemo(
    () => buildBreadcrumbChain(model.slices, effectiveParent),
    [model.slices, effectiveParent],
  );

  const resolvedPositions = useMemo(
    () => resolveScopePositions(visibleSlices, effectiveParent, layoutPositions),
    [visibleSlices, effectiveParent, layoutPositions],
  );

  const [nodes, setNodes] = useState<SliceFlowNode[]>(() =>
    buildFlowNodes(
      visibleSlices,
      resolvedPositions,
      effectiveParent,
      selectedSliceName,
      onOpenSliceWork,
    ),
  );

  const nodesRef = useRef<SliceFlowNode[]>(nodes);
  nodesRef.current = nodes;

  useEffect(() => {
    setNodes(
      buildFlowNodes(
        visibleSlices,
        resolvedPositions,
        effectiveParent,
        selectedSliceName,
        onOpenSliceWork,
      ),
    );
  }, [
    visibleSlices,
    resolvedPositions,
    effectiveParent,
    selectedSliceName,
    onOpenSliceWork,
  ]);

  const aggregatedEdges = useMemo(
    () => buildAggregatedSliceEdges(visibleSlices),
    [visibleSlices],
  );

  const flowEdges = useMemo<Edge<Record<string, unknown>>[]>(
    () =>
      aggregatedEdges.map((edge) => {
        const tierStyle = TIER_VISUAL_STYLES[edge.tier];
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: 'smoothstep',
          style: {
            stroke: tierStyle.stroke,
            strokeWidth: tierStyle.strokeWidth,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: tierStyle.stroke,
          },
          markerStart:
            edge.hasAToB && edge.hasBToA
              ? {
                  type: MarkerType.ArrowClosed,
                  color: tierStyle.stroke,
                }
              : undefined,
          data: { aggregated: edge },
        };
      }),
    [aggregatedEdges],
  );

  const onNodesChange = useCallback((changes: NodeChange<SliceFlowNode>[]) => {
    setNodes((prev) => applyNodeChanges(changes, prev));
  }, []);

  const handleNodeDragStop: OnNodeDrag<SliceFlowNode> = useCallback(
    (_event, draggedNode) => {
      if (!onLayoutChange) {
        return;
      }

      const nextPositions: Record<string, NodePosition> = {};
      for (const node of nodesRef.current) {
        nextPositions[node.id] = {
          x: node.position.x,
          y: node.position.y,
        };
      }
      nextPositions[draggedNode.id] = {
        x: draggedNode.position.x,
        y: draggedNode.position.y,
      };

      onLayoutChange(scopeKey, nextPositions);
    },
    [onLayoutChange, scopeKey],
  );

  const openActionMenuForNode = useCallback(
    (event: React.MouseEvent, node: SliceFlowNode) => {
      const coords = getRelativeCoords(
        containerRef.current,
        event.clientX,
        event.clientY,
      );
      setSelectedSliceName(node.id);
      setEdgeTooltip(null);
      setActionMenu({
        sliceName: node.id,
        x: coords.x,
        y: coords.y,
      });
    },
    [],
  );

  const handleNodeClick: NodeMouseHandler<SliceFlowNode> = useCallback(
    (event, node) => {
      openActionMenuForNode(event, node);
    },
    [openActionMenuForNode],
  );

  const handleNodeContextMenu: NodeMouseHandler<SliceFlowNode> = useCallback(
    (event, node) => {
      event.preventDefault();
      openActionMenuForNode(event, node);
    },
    [openActionMenuForNode],
  );

  const handleEdgeMouseEnter: EdgeMouseHandler<Edge<Record<string, unknown>>> =
    useCallback((event, edge) => {
      const aggregated = edge.data?.aggregated as AggregatedSliceEdge | undefined;
      if (!aggregated) return;
      const coords = getRelativeCoords(
        containerRef.current,
        event.clientX,
        event.clientY,
      );
      setEdgeTooltip((prev) =>
        prev?.pinned ? prev : { edge: aggregated, x: coords.x, y: coords.y, pinned: false },
      );
    }, []);

  const handleEdgeMouseLeave: EdgeMouseHandler<Edge<Record<string, unknown>>> =
    useCallback(() => {
      setEdgeTooltip((prev) => (prev?.pinned ? prev : null));
    }, []);

  const handleEdgeClick: EdgeMouseHandler<Edge<Record<string, unknown>>> =
    useCallback((event, edge) => {
      const aggregated = edge.data?.aggregated as AggregatedSliceEdge | undefined;
      if (!aggregated) return;
      const coords = getRelativeCoords(
        containerRef.current,
        event.clientX,
        event.clientY,
      );
      setActionMenu(null);
      setEdgeTooltip({ edge: aggregated, x: coords.x, y: coords.y, pinned: true });
    }, []);

  const handlePaneClick = useCallback(() => {
    setActionMenu(null);
    setEdgeTooltip(null);
  }, []);

  const navigateToScope = useCallback((nextParent: string | null) => {
    setZoomedParent(nextParent);
    setActionMenu(null);
    setEdgeTooltip(null);
  }, []);

  const actionSlice = useMemo(
    () =>
      actionMenu
        ? model.slices.find((s) => s.slice === actionMenu.sliceName) ?? null
        : null,
    [actionMenu, model.slices],
  );

  const inspectedSlice = useMemo(
    () =>
      inspectedSliceName
        ? model.slices.find((s) => s.slice === inspectedSliceName) ?? null
        : null,
    [inspectedSliceName, model.slices],
  );

  if (model.slices.length === 0) {
    return (
      <div
        data-testid="cto-slice-map-empty"
        className="flex h-full min-h-[360px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center"
      >
        <p className="text-sm font-semibold text-slate-800">
          No Aquila slices found
        </p>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          Add slice contracts under <code className="font-mono">aquila-slices/</code>{' '}
          to visualize your architecture map.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="cto-slice-map"
      data-scope-key={scopeKey}
      className="relative h-full min-h-[480px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
    >
      {/* Top-left 1-level hierarchy breadcrumb */}
      <nav
        aria-label="Slice hierarchy breadcrumb"
        className="absolute top-3 left-3 z-10 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-xs shadow-xs backdrop-blur-xs"
      >
        <button
          type="button"
          onClick={() => navigateToScope(null)}
          className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
            effectiveParent === null
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          Root
        </button>

        {breadcrumbs.map((crumb, index) => {
          const isCurrent = index === breadcrumbs.length - 1;
          return (
            <React.Fragment key={crumb.slice}>
              <span aria-hidden="true" className="text-slate-400">
                /
              </span>
              <button
                type="button"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => navigateToScope(crumb.slice)}
                className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                  isCurrent
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {crumb.slice}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      <ReactFlow
        nodes={nodes}
        edges={flowEdges}
        nodeTypes={NODE_TYPES}
        onNodesChange={onNodesChange}
        onNodeDragStop={handleNodeDragStop}
        onNodeClick={handleNodeClick}
        onNodeContextMenu={handleNodeContextMenu}
        onEdgeMouseEnter={handleEdgeMouseEnter}
        onEdgeMouseLeave={handleEdgeMouseLeave}
        onEdgeClick={handleEdgeClick}
        onPaneClick={handlePaneClick}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        nodesConnectable={false}
        elementsSelectable
      >
        <Background gap={20} size={1} color="#e2e8f0" />
        <Controls showInteractive={false} />
      </ReactFlow>

      {/* Node click / right-click action menu */}
      {actionMenu && actionSlice && (
        <div
          role="menu"
          aria-label={`Actions for ${actionSlice.slice}`}
          data-testid="slice-action-menu"
          style={{ left: actionMenu.x, top: actionMenu.y }}
          className="absolute z-20 min-w-[168px] rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="border-b border-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500">
            {actionSlice.slice}
          </div>

          {actionSlice.children.length > 0 &&
            actionSlice.slice !== effectiveParent && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setZoomedParent(actionSlice.slice);
                  setActionMenu(null);
                }}
                className="mt-1 flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <span>Zoom In</span>
                <span className="text-[11px] text-slate-400">
                  +{actionSlice.children.length}
                </span>
              </button>
            )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setInspectedSliceName(actionSlice.slice);
              setActionMenu(null);
            }}
            className="mt-0.5 flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-100"
          >
            See Internals
          </button>
        </div>
      )}

      {/* Hover / click relativistic edge tooltip */}
      {edgeTooltip && (
        <div
          role="tooltip"
          data-testid="edge-tooltip"
          style={{ left: edgeTooltip.x, top: edgeTooltip.y }}
          className="pointer-events-none absolute z-20 max-w-xs rounded-lg border border-slate-200 bg-slate-900 px-3 py-2 text-xs text-slate-100 shadow-lg"
        >
          <div className="flex items-center justify-between gap-3 font-semibold">
            <span>
              {edgeTooltip.edge.hasAToB && edgeTooltip.edge.hasBToA
                ? `${edgeTooltip.edge.sliceA} ↔ ${edgeTooltip.edge.sliceB}`
                : edgeTooltip.edge.hasAToB
                  ? `${edgeTooltip.edge.sliceA} → ${edgeTooltip.edge.sliceB}`
                  : `${edgeTooltip.edge.sliceB} → ${edgeTooltip.edge.sliceA}`}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-indigo-300">
              Tier {edgeTooltip.edge.tier} · {edgeTooltip.edge.weight}
            </span>
          </div>

          {edgeTooltip.edge.hasAToB && (
            <div className="mt-1 text-[11px] text-slate-300">
              <span className="font-medium text-slate-200">
                {edgeTooltip.edge.sliceA} → {edgeTooltip.edge.sliceB}:
              </span>{' '}
              {edgeTooltip.edge.aToBSymbols.length > 0
                ? edgeTooltip.edge.aToBSymbols.join(', ')
                : '(slice reference)'}
            </div>
          )}

          {edgeTooltip.edge.hasBToA && (
            <div className="mt-1 text-[11px] text-slate-300">
              <span className="font-medium text-slate-200">
                {edgeTooltip.edge.sliceB} → {edgeTooltip.edge.sliceA}:
              </span>{' '}
              {edgeTooltip.edge.bToASymbols.length > 0
                ? edgeTooltip.edge.bToASymbols.join(', ')
                : '(slice reference)'}
            </div>
          )}
        </div>
      )}

      {/* Slide-over Slice Inspector Panel */}
      {inspectedSlice && (
        <SliceInspectorPanel
          slice={inspectedSlice}
          allSlices={model.slices}
          libraries={model.libraries}
          diagnostics={model.diagnostics}
          onClose={() => setInspectedSliceName(null)}
          onSelectSlice={(nextSlice) => setInspectedSliceName(nextSlice)}
          onOpenSliceWork={onOpenSliceWork}
        />
      )}
    </div>
  );
}

export function CtoSliceMap(props: CtoSliceMapProps): React.JSX.Element {
  return (
    <ReactFlowProvider>
      <CtoSliceMapInner {...props} />
    </ReactFlowProvider>
  );
}
