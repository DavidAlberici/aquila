// @aquila-slice queue_board
// @aquila-capability browse_work_queue

import React, { useMemo, useState } from 'react';
import type {
  AquilaModel,
  SliceNode,
  WorkOrderItem,
  WorkOrderStatus,
} from '../../aquila-libraries/aquila_schema/index.js';
import { getGateTagClasses, WorkOrderDrawer } from './WorkOrderDrawer.js';

export interface QueueBoardScreenProps {
  model: AquilaModel;
  sliceFilter?: string | null;
  onClearSliceFilter?: () => void;
  onOpenSliceInMap?: (sliceName: string) => void;
}

interface ColumnConfig {
  status: WorkOrderStatus;
  title: string;
  emptyText: string;
  headerAccent: string;
  containerClass: string;
}

const WORKFLOW_COLUMNS: ColumnConfig[] = [
  {
    status: 'queue',
    title: 'Queue',
    emptyText: 'No queued work orders.',
    headerAccent: 'bg-slate-400',
    containerClass: 'border-slate-800 bg-slate-900/50',
  },
  {
    status: 'in-progress',
    title: 'In Progress',
    emptyText: 'No work orders currently executing.',
    headerAccent: 'bg-sky-400',
    containerClass: 'border-sky-500/25 bg-slate-900/60',
  },
  {
    status: 'human-in-the-loop',
    title: 'Human-in-the-Loop',
    emptyText: 'No blocked or approval-gated items.',
    headerAccent: 'bg-amber-400',
    containerClass: 'border-amber-500/35 bg-amber-950/15',
  },
  {
    status: 'completed',
    title: 'Completed',
    emptyText: 'No completed work orders.',
    headerAccent: 'bg-emerald-400',
    containerClass: 'border-emerald-500/25 bg-slate-900/50',
  },
];

function collectSliceAndDescendants(rootSlice: string, slices: SliceNode[]): Set<string> {
  const childrenBySlice = new Map<string, string[]>();

  const addChildEdge = (parent: string, child: string) => {
    const existing = childrenBySlice.get(parent);
    if (existing) {
      if (!existing.includes(child)) {
        existing.push(child);
      }
    } else {
      childrenBySlice.set(parent, [child]);
    }
  };

  for (const node of slices) {
    for (const child of node.children) {
      addChildEdge(node.slice, child);
    }
    if (node.parent) {
      addChildEdge(node.parent, node.slice);
    }
  }

  const resolved = new Set<string>([rootSlice]);
  const queue: string[] = [rootSlice];

  while (queue.length > 0) {
    const current = queue.shift() as string;
    const children = childrenBySlice.get(current) ?? [];
    for (const child of children) {
      if (!resolved.has(child)) {
        resolved.add(child);
        queue.push(child);
      }
    }
  }

  return resolved;
}

interface WorkOrderCardProps {
  order: WorkOrderItem;
  isHitlColumn: boolean;
  onOpen: () => void;
  onOpenSliceInMap?: (sliceName: string) => void;
}

function WorkOrderCard({
  order,
  isHitlColumn,
  onOpen,
  onOpenSliceInMap,
}: WorkOrderCardProps): React.JSX.Element {
  const cardBorderClass =
    isHitlColumn && order.gateTag === 'ERROR'
      ? 'border-rose-500/60 bg-rose-950/20 hover:border-rose-400/80'
      : isHitlColumn && order.gateTag === 'APPROVAL_NEEDED'
        ? 'border-amber-500/60 bg-amber-950/20 hover:border-amber-400/80'
        : 'border-slate-800 bg-slate-950/70 hover:border-slate-600';

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };

  return (
    <article
      data-testid={`work-order-card-${order.id}`}
      tabIndex={0}
      role="button"
      aria-label={`Inspect work order ${order.title || order.id}`}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      className={`cursor-pointer rounded-lg border p-3.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/60 ${cardBorderClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <code className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
          {order.id}
        </code>
        {order.gateTag ? (
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${getGateTagClasses(order.gateTag)}`}
          >
            [{order.gateTag}]
          </span>
        ) : null}
      </div>

      <h3 className="mt-2 text-sm font-semibold leading-snug text-slate-100">
        {order.title || order.id}
      </h3>

      {order.dependsOn ? (
        <div className="mt-2 inline-flex items-center gap-1 rounded border border-violet-500/35 bg-violet-500/10 px-2 py-0.5 text-[11px] text-violet-200">
          <span className="text-violet-400">Depends On:</span>
          <code className="font-mono">{order.dependsOn}</code>
        </div>
      ) : null}

      {order.targetSlices.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {order.targetSlices.map((sliceName) => (
            <button
              key={sliceName}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onOpenSliceInMap?.(sliceName);
              }}
              className="rounded border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-300 transition-colors hover:border-sky-400/70 hover:bg-sky-500/25"
            >
              {sliceName}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}

export function QueueBoardScreen({
  model,
  sliceFilter,
  onClearSliceFilter,
  onOpenSliceInMap,
}: QueueBoardScreenProps): React.JSX.Element {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const activeSliceFilter = sliceFilter?.trim() || '';

  const matchingSliceSet = useMemo(() => {
    if (!activeSliceFilter) return null;
    return collectSliceAndDescendants(activeSliceFilter, model.slices);
  }, [activeSliceFilter, model.slices]);

  const filteredItems = useMemo(() => {
    if (!matchingSliceSet) {
      return model.queue.items;
    }
    return model.queue.items.filter((item) =>
      item.targetSlices.some((target) => matchingSliceSet.has(target)),
    );
  }, [model.queue.items, matchingSliceSet]);

  const itemsByStatus = useMemo(() => {
    const grouped: Record<WorkOrderStatus, WorkOrderItem[]> = {
      queue: [],
      'in-progress': [],
      'human-in-the-loop': [],
      completed: [],
    };
    for (const item of filteredItems) {
      grouped[item.status].push(item);
    }
    return grouped;
  }, [filteredItems]);

  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return null;
    return model.queue.items.find((item) => item.id === selectedOrderId) ?? null;
  }, [model.queue.items, selectedOrderId]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 text-slate-100 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            CTO-to-CTEO Work Board
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live work orders from <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">agentic-development/development-queue/</code> across all four workflow stages.
          </p>
        </div>

        {model.queue.hasQueueDir ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1">
              {filteredItems.length} {filteredItems.length === 1 ? 'order' : 'orders'}
              {activeSliceFilter ? ' matching' : ''}
            </span>
          </div>
        ) : null}
      </header>

      {activeSliceFilter ? (
        <div
          data-testid="slice-filter-pill"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-sky-950/30 px-4 py-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-sky-200">
              Filtered by slice:{' '}
              <code className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono font-semibold text-sky-100">
                {activeSliceFilter}
              </code>
            </span>
            {matchingSliceSet && matchingSliceSet.size > 1 ? (
              <span className="text-sky-300/80">
                (including {matchingSliceSet.size - 1} descendant{' '}
                {matchingSliceSet.size - 1 === 1 ? 'slice' : 'slices'})
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClearSliceFilter}
            className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/30 hover:text-white"
          >
            Clear filter
          </button>
        </div>
      ) : null}

      {!model.queue.hasQueueDir ? (
        <section
          aria-label="Development queue not configured"
          className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-10 text-center"
        >
          <h2 className="text-base font-semibold text-slate-200">
            No development-queue directory found
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            Create <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">agentic-development/development-queue/</code>{' '}
            with <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">queue/</code>,{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">in-progress/</code>,{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">human-in-the-loop/</code>, and{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-slate-200">completed/</code>{' '}
            so <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-indigo-300">aquila-cto</code> can queue work orders and{' '}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-emerald-300">aquila-cteo</code> can autonomously claim and execute them.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {WORKFLOW_COLUMNS.map((col) => {
            const columnItems = itemsByStatus[col.status];
            return (
              <section
                key={col.status}
                aria-label={col.title}
                data-testid={`queue-column-${col.status}`}
                className={`flex min-h-[260px] flex-col rounded-xl border p-3 ${col.containerClass}`}
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${col.headerAccent}`} aria-hidden="true" />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                      {col.title}
                    </h2>
                  </div>
                  <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {columnItems.length}
                  </span>
                </div>

                {columnItems.length === 0 ? (
                  <p className="py-6 text-center text-xs italic text-slate-500">{col.emptyText}</p>
                ) : (
                  <div className="space-y-2.5">
                    {columnItems.map((order) => (
                      <WorkOrderCard
                        key={order.id}
                        order={order}
                        isHitlColumn={col.status === 'human-in-the-loop'}
                        onOpen={() => setSelectedOrderId(order.id)}
                        onOpenSliceInMap={onOpenSliceInMap}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {selectedOrder ? (
        <WorkOrderDrawer
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          onOpenSliceInMap={onOpenSliceInMap}
        />
      ) : null}
    </div>
  );
}
