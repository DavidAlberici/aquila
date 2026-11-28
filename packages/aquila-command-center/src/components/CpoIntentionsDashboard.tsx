import React, { useMemo, useState } from 'react';
import type { AquilaModel } from '../types/aquila';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  selectedIntentionId: string | null;
  onSelectIntention: (id: string) => void;
  onNavigateToSlice: (sliceName: string) => void;
}

export const CpoIntentionsDashboard: React.FC<Props> = ({
  model,
  selectedIntentionId,
  onSelectIntention,
  onNavigateToSlice,
}) => {
  const [selectedPersona, setSelectedPersona] = useState<string>('All');
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<string | null>(
    model.queueItems[0]?.id ?? null,
  );

  const personas = useMemo(() => {
    const set = new Set<string>();
    for (const item of model.intentions) {
      for (const p of item.personas) set.add(p);
    }
    return ['All', ...Array.from(set)];
  }, [model.intentions]);

  const activeIntention = useMemo(() => {
    if (selectedIntentionId) {
      const found = model.intentions.find((i) => i.id === selectedIntentionId);
      if (found) return found;
    }
    return model.intentions[0] ?? null;
  }, [model.intentions, selectedIntentionId]);

  const queueCounts = useMemo(() => {
    const counts = { queue: 0, 'in-progress': 0, 'human-in-the-loop': 0, completed: 0 };
    for (const q of model.queueItems) {
      if (q.status in counts) counts[q.status as keyof typeof counts]++;
    }
    return counts;
  }, [model.queueItems]);

  const activeWorkOrder = useMemo(
    () => model.queueItems.find((w) => w.id === selectedWorkOrderId) ?? null,
    [model.queueItems, selectedWorkOrderId],
  );

  // Build SVG Traceability Diagram coordinates for activeIntention
  const traceCaps = activeIntention ? activeIntention.enablingSlices : [];
  const traceSlices = activeIntention ? activeIntention.enablingSliceNames : [];
  const traceSvgHeight = Math.max(150, Math.max(traceCaps.length, traceSlices.length, 1) * 44 + 28);

  return (
    <div className="aq-split">
      {/* LEFT: Persona Filter, Visual Value Traceability SVG & Intentions Catalog */}
      <div className="aq-panel" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            paddingBottom: 12,
            marginBottom: 12,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>CPO Product Intentions &amp; Value Traceability</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              Maps catalogued product intentions (<code>aquila-intentions.md</code>) to live capabilities and slices
            </div>
          </div>

          {personas.length > 1 && (
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {personas.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`aq-btn ${selectedPersona === p ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedPersona(p);
                    const first = model.intentions.find((i) => p === 'All' || i.personas.includes(p));
                    if (first) onSelectIntention(first.id);
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Visual Traceability Graph for Active Intention */}
        {activeIntention && (
          <div
            className="aq-card"
            style={{ marginBottom: 14, padding: 12, background: 'var(--bg-subtle)' }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                marginBottom: 8,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: 13 }}>{activeIntention.title}</span>
              <span className="aq-pill mono" style={{ color: 'var(--primary)' }}>
                {activeIntention.id}
              </span>
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 10 }}>
              {activeIntention.summary}
            </div>

            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg
                viewBox={`0 0 820 ${traceSvgHeight}`}
                style={{ width: '100%', height: 'auto', minWidth: 580, display: 'block' }}
              >
                <defs>
                  <marker
                    id="cpo-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary)" />
                  </marker>
                </defs>

                {/* Column 1: Intention Box */}
                <g>
                  <rect
                    x={10}
                    y={traceSvgHeight / 2 - 28}
                    width={220}
                    height={56}
                    rx={7}
                    fill="var(--card)"
                    stroke="var(--primary)"
                    strokeWidth={2}
                  />
                  <text
                    x={22}
                    y={traceSvgHeight / 2 - 5}
                    fill="var(--fg)"
                    fontSize={12}
                    fontWeight={700}
                    className="mono"
                  >
                    {activeIntention.id.slice(0, 26)}
                  </text>
                  <text x={22} y={traceSvgHeight / 2 + 14} fill="var(--muted)" fontSize={11}>
                    {activeIntention.personas.join(', ') || 'All Actors'}
                  </text>
                </g>

                {/* Column 2: Capabilities */}
                {traceCaps.map((capRef, idx) => {
                  const totalH = traceCaps.length * 40 - 8;
                  const cy = (traceSvgHeight - totalH) / 2 + idx * 40;
                  const [slicePart, capSlug] = capRef.split('/');
                  const targetSliceIdx = Math.max(0, traceSlices.indexOf(slicePart));
                  const sliceTotalH = traceSlices.length * 42 - 8;
                  const sy = (traceSvgHeight - sliceTotalH) / 2 + targetSliceIdx * 42 + 17;

                  return (
                    <g key={capRef}>
                      <path
                        d={`M 230 ${traceSvgHeight / 2} C 265 ${traceSvgHeight / 2}, 265 ${cy + 16}, 300 ${cy + 16}`}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth={1.6}
                        className="aq-edge-animated"
                        markerEnd="url(#cpo-arrow)"
                      />
                      <rect
                        x={300}
                        y={cy}
                        width={240}
                        height={32}
                        rx={6}
                        fill="var(--card)"
                        stroke="var(--card-border)"
                        strokeWidth={1.3}
                      />
                      <text
                        x={310}
                        y={cy + 20}
                        fill="var(--fg)"
                        fontSize={11.5}
                        className="mono"
                      >
                        {(capSlug || capRef).slice(0, 30)}
                      </text>
                      <path
                        d={`M 540 ${cy + 16} C 575 ${cy + 16}, 575 ${sy}, 610 ${sy}`}
                        fill="none"
                        stroke="var(--success)"
                        strokeWidth={1.6}
                        markerEnd="url(#cpo-arrow)"
                      />
                    </g>
                  );
                })}

                {/* Column 3: Enabling Slices (Clickable to jump to CTO Topology!) */}
                {traceSlices.map((slName, idx) => {
                  const sliceTotalH = traceSlices.length * 42 - 8;
                  const sy = (traceSvgHeight - sliceTotalH) / 2 + idx * 42;
                  const sliceMeta = model.slices.find((s) => s.slice === slName);
                  return (
                    <g
                      key={slName}
                      className="aq-svg-node"
                      onClick={() => onNavigateToSlice(slName)}
                    >
                      <rect
                        className="aq-node-box"
                        x={610}
                        y={sy}
                        width={200}
                        height={34}
                        rx={6}
                        fill="var(--card)"
                        stroke="var(--success)"
                        strokeWidth={1.7}
                      />
                      <text x={622} y={sy + 21} fill="var(--fg)" fontSize={12} fontWeight={700} className="mono">
                        {slName} {sliceMeta?.db_prefix ? `[${sliceMeta.db_prefix}]` : '→'}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}

        {/* Intentions Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 8,
          }}
        >
          {model.intentions.map((item, idx) => {
            const matches = selectedPersona === 'All' || item.personas.includes(selectedPersona);
            const isSel = activeIntention?.id === item.id;
            const code = `I-${String(idx + 1).padStart(2, '0')}`;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectIntention(item.id)}
                style={{
                  textAlign: 'left',
                  background: 'var(--card)',
                  border: isSel ? '1.8px solid var(--primary)' : '1px solid var(--card-border)',
                  borderRadius: 7,
                  padding: '9px 11px',
                  cursor: 'pointer',
                  opacity: matches ? 1 : 0.3,
                  transition: 'all 140ms ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                  <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)' }}>
                    {code} · {item.id}
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      color: item.enablingSlices.length > 0 ? 'var(--success)' : 'var(--warning)',
                    }}
                  >
                    {item.enablingSlices.length} cap
                  </span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--fg)' }}>{item.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT: CTO -> CTEO Development Queue Pipeline */}
      <div className="aq-panel" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>CTO → CTEO Execution Queue</div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              agentic-development/development-queue/
            </div>
          </div>
          <span className="aq-pill mono" style={{ color: 'var(--success)' }}>
            {queueCounts.completed}/{model.queueItems.length} Done
          </span>
        </div>

        {/* 4 Stage Counters */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
          {[
            ['queue/', queueCounts.queue, 'var(--fg)'],
            ['in-progress/', queueCounts['in-progress'], 'var(--primary)'],
            ['hitl/', queueCounts['human-in-the-loop'], 'var(--warning)'],
            ['completed/', queueCounts.completed, 'var(--success)'],
          ].map(([label, count, color]) => (
            <div key={String(label)} className="aq-card" style={{ textAlign: 'center', padding: '8px 6px' }}>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: String(color) }}>
                {count}
              </div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* Work Orders List */}
        <div style={{ display: 'grid', gap: 7, marginBottom: 14 }}>
          {model.queueItems.length === 0 ? (
            <div className="aq-card" style={{ color: 'var(--muted)', textAlign: 'center' }}>
              No work orders in <code>development-queue/</code> yet.
            </div>
          ) : (
            model.queueItems.map((wo) => {
              const isSel = activeWorkOrder?.id === wo.id;
              const statusColor =
                wo.status === 'completed'
                  ? 'var(--success)'
                  : wo.status === 'human-in-the-loop'
                    ? 'var(--error)'
                    : wo.status === 'in-progress'
                      ? 'var(--primary)'
                      : 'var(--warning)';
              return (
                <button
                  key={wo.id}
                  type="button"
                  onClick={() => setSelectedWorkOrderId(wo.id)}
                  style={{
                    textAlign: 'left',
                    background: 'var(--card)',
                    border: isSel ? '1.8px solid var(--primary)' : '1px solid var(--card-border)',
                    borderRadius: 7,
                    padding: '9px 11px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--fg)' }}>
                      {wo.id}
                    </span>
                    <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: statusColor }}>
                      {wo.status.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{wo.title}</div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Work Order Detail */}
        {activeWorkOrder && (
          <div className="aq-card" style={{ background: 'var(--bg-subtle)' }}>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 6 }}>
              {activeWorkOrder.filePath}
            </div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>{activeWorkOrder.title}</div>

            {activeWorkOrder.targetSlices.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600, marginRight: 6 }}>Target Slices:</span>
                <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 5 }}>
                  {activeWorkOrder.targetSlices.map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      className="aq-pill aq-pill-btn mono"
                      onClick={() => onNavigateToSlice(sl)}
                    >
                      {sl} →
                    </button>
                  ))}
                </span>
              </div>
            )}

            {activeWorkOrder.dependsOn && (
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 8 }}>
                Depends On: {activeWorkOrder.dependsOn}
              </div>
            )}

            {activeWorkOrder.summarySection && <MarkdownBlock content={activeWorkOrder.summarySection} />}
          </div>
        )}
      </div>
    </div>
  );
};
