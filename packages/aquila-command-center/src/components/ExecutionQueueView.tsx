import React, { useMemo, useState } from 'react';
import type { AquilaModel } from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle } from '../utils/format';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  selectedWorkOrderId: string | null;
  onSelectWorkOrder: (workOrderId: string) => void;
  onOpenSlice: (sliceName: string) => void;
  onLocateSliceInTopology: (sliceName: string) => void;
}

type StatusFilter = 'all' | 'in-progress' | 'human-in-the-loop' | 'queue' | 'completed';

export const ExecutionQueueView: React.FC<Props> = ({
  model,
  selectedWorkOrderId,
  onSelectWorkOrder,
  onOpenSlice,
  onLocateSliceInTopology,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFullBody, setShowFullBody] = useState<boolean>(false);

  const sliceMap = useMemo(
    () => new Map(model.slices.map((s) => [s.slice, s])),
    [model.slices],
  );

  const queueCounts = useMemo(() => {
    const counts = { queue: 0, 'in-progress': 0, 'human-in-the-loop': 0, completed: 0 };
    for (const q of model.queueItems) {
      if (q.status in counts) counts[q.status as keyof typeof counts]++;
    }
    return counts;
  }, [model.queueItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return model.queueItems.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        item.id,
        item.title,
        item.status,
        ...item.targetSlices,
        ...item.targetLibraries,
        item.summarySection,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [model.queueItems, statusFilter, searchQuery]);

  const activeWorkOrder = useMemo(() => {
    if (selectedWorkOrderId) {
      const exact = model.queueItems.find((w) => w.id === selectedWorkOrderId);
      if (exact) return exact;
    }
    return filteredItems[0] ?? model.queueItems[0] ?? null;
  }, [model.queueItems, filteredItems, selectedWorkOrderId]);

  const dependencyTarget = useMemo(() => {
    if (!activeWorkOrder?.dependsOn) return null;
    const depClean = activeWorkOrder.dependsOn.replace(/\.md$/i, '');
    return model.queueItems.find((w) => w.id === depClean || w.fileName === activeWorkOrder.dependsOn) ?? null;
  }, [activeWorkOrder, model.queueItems]);

  const statusColor = (status: string) =>
    status === 'completed'
      ? 'var(--success)'
      : status === 'human-in-the-loop'
        ? 'var(--error)'
        : status === 'in-progress'
          ? 'var(--primary)'
          : 'var(--warning)';

  const statusLabel = (status: string) =>
    status === 'human-in-the-loop'
      ? 'HUMAN IN THE LOOP'
      : status === 'in-progress'
        ? 'IN PROGRESS'
        : status === 'queue'
          ? 'QUEUED'
          : status.toUpperCase();

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {/* Pipeline Overview & Stage Filters */}
      <div className="aq-panel" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 700 }}>CTO → CTEO Execution Queue</div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              agentic-development/development-queue/ · Asynchronous Planner → Executor Pipeline
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {queueCounts['human-in-the-loop'] > 0 && (
              <span className="aq-pill mono" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>
                ⚠ {queueCounts['human-in-the-loop']} Awaiting Human Decision
              </span>
            )}
            <span className="aq-pill mono" style={{ color: 'var(--success)' }}>
              {queueCounts.completed}/{model.queueItems.length} Completed
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
          }}
        >
          {(
            [
              ['all', 'All Work Orders', model.queueItems.length, 'var(--fg)', 'total'],
              ['in-progress', 'In Progress', queueCounts['in-progress'], 'var(--primary)', 'in-progress/'],
              ['human-in-the-loop', 'Human in the Loop', queueCounts['human-in-the-loop'], 'var(--error)', 'human-in-the-loop/'],
              ['queue', 'Queued', queueCounts.queue, 'var(--warning)', 'queue/'],
              ['completed', 'Completed', queueCounts.completed, 'var(--success)', 'completed/'],
            ] as const
          ).map(([key, title, count, color, folder]) => {
            const active = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(active && key !== 'all' ? 'all' : key)}
                className="aq-card"
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: active ? '1.8px solid var(--primary)' : '1px solid var(--card-border)',
                  background: active ? 'var(--card-hover)' : 'var(--card)',
                  transition: 'all 130ms ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg)' }}>{title}</span>
                  <span className="mono" style={{ fontSize: 19, fontWeight: 700, color }}>
                    {count}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 2 }}>
                  {folder}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Split List + Work Order Detail */}
      <div className="aq-split">
        {/* LEFT: Filtered Work Orders */}
        <div className="aq-panel" style={{ padding: 16 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              marginBottom: 12,
              flexWrap: 'wrap',
            }}
          >
            <input
              type="text"
              className="aq-input"
              placeholder="Search work orders, target slices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ flex: '1 1 220px' }}
            />
            {statusFilter !== 'all' && (
              <button type="button" className="aq-btn" onClick={() => setStatusFilter('all')}>
                Clear Filter
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            {filteredItems.length === 0 ? (
              <div className="aq-card" style={{ color: 'var(--muted)', textAlign: 'center', padding: 24 }}>
                {model.queueItems.length === 0
                  ? 'No work orders in development-queue/ yet.'
                  : 'No work orders match the active filter.'}
              </div>
            ) : (
              filteredItems.map((wo) => {
                const isSel = activeWorkOrder?.id === wo.id;
                return (
                  <button
                    key={wo.id}
                    type="button"
                    onClick={() => onSelectWorkOrder(wo.id)}
                    style={{
                      textAlign: 'left',
                      background: isSel ? 'var(--card-hover)' : 'var(--card)',
                      border: isSel ? '1.8px solid var(--primary)' : '1px solid var(--card-border)',
                      borderRadius: 8,
                      padding: '11px 13px',
                      cursor: 'pointer',
                      transition: 'all 130ms ease',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fg)' }}>{wo.title}</span>
                      <span
                        className="aq-pill mono"
                        style={{
                          fontSize: 10.5,
                          color: statusColor(wo.status),
                          flexShrink: 0,
                        }}
                      >
                        {statusLabel(wo.status)}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 6,
                      }}
                    >
                      <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {wo.id}
                      </span>
                      {wo.targetSlices.length > 0 && (
                        <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {wo.targetSlices.length} target slice{wo.targetSlices.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: Sticky Work Order Inspector */}
        <div className="aq-panel aq-sticky-side" style={{ padding: 16 }}>
          {!activeWorkOrder ? (
            <div style={{ color: 'var(--muted)', padding: 12 }}>
              Select any work order on the left to inspect its targets, dependencies, and specification.
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                  marginBottom: 6,
                }}
              >
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--fg)' }}>
                  {activeWorkOrder.title}
                </div>
                <span
                  className="aq-pill mono"
                  style={{ color: statusColor(activeWorkOrder.status), flexShrink: 0 }}
                >
                  {statusLabel(activeWorkOrder.status)}
                </span>
              </div>

              <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 12 }}>
                {activeWorkOrder.filePath}
              </div>

              {activeWorkOrder.targetSlices.length > 0 && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Target Slices</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeWorkOrder.targetSlices.map((sl) => {
                      const sliceObj = sliceMap.get(sl);
                      return (
                        <span key={sl} style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            type="button"
                            className="aq-pill aq-pill-btn"
                            onClick={() => onOpenSlice(sl)}
                            title={`Open ${sl} slice page`}
                          >
                            {getSliceDisplayTitle(sliceObj, sl)} →
                          </button>
                          <button
                            type="button"
                            className="aq-pill aq-pill-btn mono"
                            onClick={() => onLocateSliceInTopology(sl)}
                            title="Locate slice on CTO Topology Map"
                            style={{ color: 'var(--muted)', fontSize: 10.5 }}
                          >
                            CTO Map
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeWorkOrder.targetLibraries.length > 0 && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Target Libraries</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeWorkOrder.targetLibraries.map((lib) => (
                      <button
                        key={lib}
                        type="button"
                        className="aq-pill aq-pill-btn"
                        onClick={() => onLocateSliceInTopology(`lib:${lib}`)}
                      >
                        {formatEntityTitle(lib)} →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeWorkOrder.dependsOn && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>Depends On</div>
                  {dependencyTarget ? (
                    <button
                      type="button"
                      className="aq-pill aq-pill-btn"
                      onClick={() => onSelectWorkOrder(dependencyTarget.id)}
                    >
                      {dependencyTarget.title} ({dependencyTarget.id}) →
                    </button>
                  ) : (
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {activeWorkOrder.dependsOn}
                    </span>
                  )}
                </div>
              )}

              <div className="aq-card" style={{ background: 'var(--bg-subtle)' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 700 }}>
                    {showFullBody && activeWorkOrder.body ? 'Full Work Order Specification' : 'Objective & Context'}
                  </span>
                  {activeWorkOrder.body && activeWorkOrder.body.length > activeWorkOrder.summarySection.length && (
                    <button
                      type="button"
                      className="aq-btn"
                      style={{ padding: '3px 8px', fontSize: 11 }}
                      onClick={() => setShowFullBody(!showFullBody)}
                    >
                      {showFullBody ? 'Show Summary' : 'Show Full Work Order'}
                    </button>
                  )}
                </div>
                <MarkdownBlock
                  content={
                    showFullBody && activeWorkOrder.body
                      ? activeWorkOrder.body
                      : activeWorkOrder.summarySection || activeWorkOrder.body || ''
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
