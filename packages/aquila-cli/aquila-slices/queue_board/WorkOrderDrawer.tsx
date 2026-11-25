// @aquila-slice queue_board
// @aquila-capability browse_work_queue

import React, { useEffect } from 'react';
import type {
  WorkOrderGateTag,
  WorkOrderItem,
  WorkOrderStatus,
} from '../../aquila-libraries/aquila_schema/index.js';
import { QueueMarkdown } from './QueueMarkdown.js';

export interface WorkOrderDrawerProps {
  order: WorkOrderItem;
  onClose: () => void;
  onOpenSliceInMap?: (sliceName: string) => void;
}

const STATUS_BADGE_CLASSES: Record<WorkOrderStatus, string> = {
  queue: 'border-slate-600 bg-slate-800/80 text-slate-200',
  'in-progress': 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  'human-in-the-loop': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  completed: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
};

const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  queue: 'Queue',
  'in-progress': 'In Progress',
  'human-in-the-loop': 'Human-in-the-Loop',
  completed: 'Completed',
};

export function getGateTagClasses(gateTag: Exclude<WorkOrderGateTag, null>): string {
  return gateTag === 'ERROR'
    ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
    : 'border-amber-500/60 bg-amber-500/20 text-amber-200';
}

interface MarkdownSectionProps {
  title: string;
  content: string;
  emptyLabel?: string;
}

function MarkdownSection({ title, content, emptyLabel }: MarkdownSectionProps): React.JSX.Element {
  return (
    <section className="space-y-1.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </h3>
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
        <QueueMarkdown content={content} emptyLabel={emptyLabel} />
      </div>
    </section>
  );
}

export function WorkOrderDrawer({
  order,
  onClose,
  onOpenSliceInMap,
}: WorkOrderDrawerProps): React.JSX.Element {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Work order details: ${order.title || order.id}`}
        data-testid="work-order-drawer"
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-950 text-slate-100 shadow-2xl"
      >
        <header className="space-y-3 border-b border-slate-800 bg-slate-900/90 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                  {order.id}
                </code>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE_CLASSES[order.status]}`}
                >
                  {STATUS_LABELS[order.status]}
                </span>
                {order.gateTag ? (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${getGateTagClasses(order.gateTag)}`}
                  >
                    [{order.gateTag}]
                  </span>
                ) : null}
              </div>

              <h2 className="text-lg font-bold tracking-tight text-slate-50">
                {order.title || order.id}
              </h2>

              {order.summary ? (
                <p className="text-xs leading-relaxed text-slate-300">{order.summary}</p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail drawer"
              className="shrink-0 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-700 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {order.dependsOn ? (
              <span className="inline-flex items-center gap-1 rounded border border-violet-500/35 bg-violet-500/10 px-2 py-0.5 text-violet-200">
                <span className="text-violet-400">Depends on:</span>
                <code className="font-mono">{order.dependsOn}</code>
              </span>
            ) : null}

            {order.resumeBranch ? (
              <span className="inline-flex items-center gap-1 rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
                <span className="text-cyan-400">Resume branch:</span>
                <code className="font-mono">{order.resumeBranch}</code>
              </span>
            ) : null}

            {order.createdBy ? (
              <span className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-slate-400">
                By {order.createdBy}
              </span>
            ) : null}
          </div>

          {order.targetSlices.length > 0 || order.targetLibraries.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {order.targetSlices.map((sliceName) => (
                <button
                  key={sliceName}
                  type="button"
                  onClick={() => onOpenSliceInMap?.(sliceName)}
                  className="inline-flex items-center gap-1 rounded border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-sky-500/20"
                >
                  <span>{sliceName}</span>
                  <span className="font-sans text-[10px] text-sky-400/80">→ Map</span>
                </button>
              ))}
              {order.targetLibraries.map((libName) => (
                <code
                  key={libName}
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                >
                  lib:{libName}
                </code>
              ))}
            </div>
          ) : null}
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <MarkdownSection
            title="Objective"
            content={order.objectiveMarkdown}
            emptyLabel="No objective recorded."
          />
          <MarkdownSection
            title="Specs"
            content={order.specsMarkdown}
            emptyLabel="No specs recorded."
          />
          <MarkdownSection
            title="Host Glue"
            content={order.glueMarkdown}
            emptyLabel="No host glue recorded."
          />
          <MarkdownSection
            title="Decisions"
            content={order.decisionsMarkdown}
            emptyLabel="No decisions recorded."
          />
          <MarkdownSection
            title="Receipt"
            content={order.receiptMarkdown}
            emptyLabel="No receipt recorded yet."
          />
        </div>
      </aside>
    </div>
  );
}
