import React, { useMemo, useState } from 'react';
import type { AquilaModel, AquilaPurpose } from '../types/aquila';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  selectedPurposeId: string | null;
  onSelectPurpose: (id: string) => void;
  onNavigateToSlice: (sliceName: string) => void;
}

export const CpoPurposesDashboard: React.FC<Props> = ({
  model,
  selectedPurposeId,
  onSelectPurpose,
  onNavigateToSlice,
}) => {
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<string | null>(
    model.queueItems[0]?.id ?? null,
  );

  const purposeById = useMemo(
    () => new Map<string, AquilaPurpose>(model.purposes.map((p) => [p.id, p])),
    [model.purposes],
  );

  const hasNestedPurposes = useMemo(
    () => model.purposes.some((p) => p.children.length > 0),
    [model.purposes],
  );

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const toggleCollapsed = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () =>
    setCollapsedIds(new Set(model.purposes.filter((p) => p.children.length > 0).map((p) => p.id)));

  const visiblePurposes = useMemo(() => {
    return model.purposes.filter((p) => !p.ancestors.some((anc) => collapsedIds.has(anc)));
  }, [model.purposes, collapsedIds]);

  const activePurpose = useMemo(() => {
    if (selectedPurposeId) {
      const found = purposeById.get(selectedPurposeId);
      if (found) return found;
    }
    return model.purposes[0] ?? null;
  }, [model.purposes, purposeById, selectedPurposeId]);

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

  // Build SVG Traceability Diagram coordinates for activePurpose (rolled up across self + descendants)
  const traceCaps = activePurpose ? activePurpose.enablingCapabilities : [];
  const directCapSet = useMemo(
    () => new Set(activePurpose ? activePurpose.directCapabilities : []),
    [activePurpose],
  );
  const traceSlices = activePurpose ? activePurpose.enablingSliceNames : [];
  const traceSvgHeight = Math.max(150, Math.max(traceCaps.length, traceSlices.length, 1) * 44 + 28);

  return (
    <div className="aq-split">
      {/* LEFT: Visual Value Traceability SVG & Nestable Purposes Tree */}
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
            <div style={{ fontSize: 15, fontWeight: 700 }}>CPO Product Purposes &amp; Value Traceability</div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              Maps nestable product purposes (<code>aquila-purposes.md</code>) to live capabilities and slices
            </div>
          </div>

          {hasNestedPurposes && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="aq-btn" onClick={expandAll}>
                Expand All
              </button>
              <button type="button" className="aq-btn" onClick={collapseAll}>
                Collapse All
              </button>
            </div>
          )}
        </div>

        {/* Visual Traceability Graph for Active Purpose */}
        {activePurpose && (
          <div
            className="aq-card"
            style={{ marginBottom: 14, padding: 12, background: 'var(--bg-subtle)' }}
          >
            {/* Ancestor Breadcrumbs */}
            {activePurpose.ancestors.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 5,
                  marginBottom: 8,
                  fontSize: 11.5,
                }}
              >
                {activePurpose.ancestors.map((ancId) => {
                  const anc = purposeById.get(ancId);
                  return (
                    <React.Fragment key={ancId}>
                      <button
                        type="button"
                        className="aq-pill aq-pill-btn mono"
                        onClick={() => onSelectPurpose(ancId)}
                        title={anc?.title || ancId}
                      >
                        {anc ? `${anc.code} · ${anc.title}` : ancId}
                      </button>
                      <span style={{ color: 'var(--muted)' }}>›</span>
                    </React.Fragment>
                  );
                })}
                <span className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                  {activePurpose.code}
                </span>
              </div>
            )}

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
              <span style={{ fontWeight: 700, fontSize: 13.5 }}>{activePurpose.title}</span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {activePurpose.children.length > 0 && (
                  <span
                    className="aq-pill mono"
                    style={{
                      color: activePurpose.own_capabilities ? 'var(--warning)' : 'var(--muted)',
                    }}
                  >
                    {activePurpose.own_capabilities ? 'own + children' : 'children only'}
                  </span>
                )}
                <span className="aq-pill mono" style={{ color: 'var(--primary)' }}>
                  {activePurpose.code} · {activePurpose.id}
                </span>
              </div>
            </div>

            {activePurpose.summary && (
              <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 10 }}>
                {activePurpose.summary}
              </div>
            )}

            {/* Direct Children Quick Drill-Down */}
            {activePurpose.children.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600, marginRight: 6 }}>
                  Child Purposes ({activePurpose.children.length}):
                </span>
                <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 5 }}>
                  {activePurpose.children.map((cid) => {
                    const ch = purposeById.get(cid);
                    return (
                      <button
                        key={cid}
                        type="button"
                        className="aq-pill aq-pill-btn mono"
                        onClick={() => onSelectPurpose(cid)}
                      >
                        {ch ? `${ch.code} · ${ch.title}` : cid} ({ch?.enablingCapabilities.length ?? 0} cap) →
                      </button>
                    );
                  })}
                </span>
              </div>
            )}

            {traceCaps.length === 0 ? (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: '1px dashed var(--border)',
                  color: 'var(--muted)',
                  fontSize: 12,
                }}
              >
                0 capabilities attached to this purpose (or its descendants) yet.
              </div>
            ) : (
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

                  {/* Column 1: Purpose Box */}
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
                      {activePurpose.id.slice(0, 26)}
                    </text>
                    <text x={22} y={traceSvgHeight / 2 + 14} fill="var(--muted)" fontSize={11}>
                      {`${traceCaps.length} cap · ${traceSlices.length} slice${traceSlices.length === 1 ? '' : 's'}`}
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
                    const isViaChild = activePurpose.children.length > 0 && !directCapSet.has(capRef);

                    return (
                      <g key={capRef}>
                        <path
                          d={`M 230 ${traceSvgHeight / 2} C 265 ${traceSvgHeight / 2}, 265 ${cy + 16}, 300 ${cy + 16}`}
                          fill="none"
                          stroke="var(--primary)"
                          strokeWidth={1.6}
                          strokeDasharray={isViaChild ? '4 3' : undefined}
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
                          {(capSlug || capRef).slice(0, 28)}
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
            )}
          </div>
        )}

        {/* Purposes Hierarchy / Tree */}
        <div
          style={
            hasNestedPurposes
              ? { display: 'grid', gap: 6 }
              : {
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: 8,
                }
          }
        >
          {visiblePurposes.map((item) => {
            const isSel = activePurpose?.id === item.id;
            const hasChildren = item.children.length > 0;
            const isCollapsed = collapsedIds.has(item.id);
            const totalCapCount = item.enablingCapabilities.length;
            const ownCapCount = item.directCapabilities.length;

            return (
              <div
                key={item.id}
                onClick={() => onSelectPurpose(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPurpose(item.id);
                  }
                }}
                style={{
                  marginLeft: hasNestedPurposes ? item.depth * 22 : 0,
                  textAlign: 'left',
                  background: 'var(--card)',
                  border: isSel ? '1.8px solid var(--primary)' : '1px solid var(--card-border)',
                  borderLeft:
                    hasNestedPurposes && item.depth > 0 && !isSel
                      ? '3px solid var(--border)'
                      : undefined,
                  borderRadius: 7,
                  padding: '9px 11px',
                  cursor: 'pointer',
                  transition: 'all 140ms ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={(e) => toggleCollapsed(item.id, e)}
                        title={isCollapsed ? 'Expand child purposes' : 'Collapse child purposes'}
                        style={{
                          background: 'var(--bg-subtle)',
                          border: '1px solid var(--border)',
                          borderRadius: 4,
                          color: 'var(--fg)',
                          width: 20,
                          height: 20,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          cursor: 'pointer',
                          padding: 0,
                          flexShrink: 0,
                        }}
                      >
                        {isCollapsed ? '▸' : '▾'}
                      </button>
                    )}
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)' }}>
                      {item.code} · {item.id}
                    </span>
                    {hasChildren && (
                      <span
                        className="mono"
                        style={{
                          fontSize: 10.5,
                          color: item.own_capabilities ? 'var(--warning)' : 'var(--muted)',
                        }}
                      >
                        [{item.children.length} sub{item.own_capabilities ? ' · +own' : ''}]
                      </span>
                    )}
                  </div>

                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      flexShrink: 0,
                      color: totalCapCount > 0 ? 'var(--success)' : 'var(--warning)',
                    }}
                  >
                    {totalCapCount} cap
                    {hasChildren && item.own_capabilities && ownCapCount > 0 ? ` (${ownCapCount} own)` : ''}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--fg)' }}>{item.title}</div>
              </div>
            );
          })}
        </div>

        {model.meta.purposesVision && (
          <details className="aq-card" style={{ marginTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 12.5 }}>
              Product Vision &amp; Notes (<code>aquila-purposes.md</code>)
            </summary>
            <div style={{ marginTop: 8 }}>
              <MarkdownBlock content={model.meta.purposesVision} />
            </div>
          </details>
        )}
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
