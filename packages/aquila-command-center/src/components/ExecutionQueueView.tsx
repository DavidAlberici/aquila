import React, { useMemo, useState } from 'react';
import type { AquilaFlowAgent, AquilaModel, AquilaQueueItem } from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle } from '../utils/format';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  selectedWorkOrderId: string | null;
  onSelectWorkOrder: (itemId: string) => void;
  onOpenSlice: (sliceName: string) => void;
  onLocateSliceInTopology: (sliceName: string) => void;
  onOpenPurpose?: (purposeId: string, useCaseId?: string | null) => void;
}

type StatusFilter = 'all' | 'pending' | 'in-progress' | 'done';

const NODE_W = 178;
const NODE_H = 84;
const COL_GAP = 70;
const ROW_GAP = 26;
const PAD = 18;

const statusColor = (status: string) =>
  status === 'done' ? 'var(--success)' : status === 'in-progress' ? 'var(--primary)' : 'var(--warning)';

const typeColor = (type: string | null) =>
  type === 'hitl-escalation'
    ? 'var(--error)'
    : type === 'work-order'
      ? 'var(--primary)'
      : type === 'bug-report'
        ? 'var(--warning)'
        : 'var(--accent-indigo)';

const audienceColor = (audience: string | null) =>
  audience === 'product' ? 'var(--accent-indigo)' : audience === 'tech' ? 'var(--primary)' : 'var(--muted)';

const itemKey = (q: AquilaQueueItem) => `${q.queue}/${q.status}/${q.id}`;

/** Lay agents out in columns by forward `can_message` depth (back-edges such as bug-reports curve above). */
function layoutPipeline(agents: AquilaFlowAgent[]) {
  const ids = agents.map((a) => a.id);
  const incoming = new Map<string, number>(ids.map((id) => [id, 0]));
  for (const a of agents) for (const t of a.canMessage) if (incoming.has(t)) incoming.set(t, (incoming.get(t) ?? 0) + 1);
  const depth = new Map<string, number>();
  const roots = agents.filter((a) => (incoming.get(a.id) ?? 0) === 0).map((a) => a.id);
  const queue = roots.length > 0 ? [...roots] : ids.slice(0, 1);
  for (const r of queue) depth.set(r, 0);
  while (queue.length > 0) {
    const cur = queue.shift() as string;
    const agent = agents.find((a) => a.id === cur);
    for (const t of agent?.canMessage ?? []) {
      if (!incoming.has(t) || depth.has(t)) continue;
      depth.set(t, (depth.get(cur) ?? 0) + 1);
      queue.push(t);
    }
  }
  let maxDepth = Math.max(0, ...Array.from(depth.values()));
  for (const id of ids) if (!depth.has(id)) depth.set(id, ++maxDepth);
  const columns = new Map<number, string[]>();
  for (const id of ids) {
    const d = depth.get(id) ?? 0;
    columns.set(d, [...(columns.get(d) ?? []), id]);
  }
  const colCount = Math.max(1, ...Array.from(columns.keys()).map((k) => k + 1));
  const maxRows = Math.max(1, ...Array.from(columns.values()).map((c) => c.length));
  const pos = new Map<string, { x: number; y: number }>();
  const topOffset = 46;
  for (const [d, col] of columns.entries()) {
    col.forEach((id, idx) => {
      const colHeight = col.length * NODE_H + (col.length - 1) * ROW_GAP;
      const areaHeight = maxRows * NODE_H + (maxRows - 1) * ROW_GAP;
      pos.set(id, {
        x: PAD + d * (NODE_W + COL_GAP),
        y: topOffset + (areaHeight - colHeight) / 2 + idx * (NODE_H + ROW_GAP),
      });
    });
  }
  const width = PAD * 2 + colCount * NODE_W + (colCount - 1) * COL_GAP;
  const agentsBottom = topOffset + maxRows * NODE_H + (maxRows - 1) * ROW_GAP;
  const humanY = agentsBottom + 58;
  const height = humanY + 64 + PAD;
  return { pos, depth, width: Math.max(width, 420), humanY, height };
}

export const ExecutionQueueView: React.FC<Props> = ({
  model,
  selectedWorkOrderId,
  onSelectWorkOrder,
  onOpenSlice,
  onLocateSliceInTopology,
  onOpenPurpose,
}) => {
  const flow = model.flow;
  const [queueFilter, setQueueFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFullBody, setShowFullBody] = useState<boolean>(false);

  const sliceMap = useMemo(() => new Map(model.slices.map((s) => [s.slice, s])), [model.slices]);
  const useCaseOwner = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of model.purposes) for (const uc of p.useCases ?? []) m.set(uc.id, p.id);
    return m;
  }, [model.purposes]);

  const layout = useMemo(() => layoutPipeline(flow.agents), [flow.agents]);

  const queueTotals = useMemo(() => {
    const totals = new Map<string, number>();
    for (const q of model.queueItems) totals.set(q.queue, (totals.get(q.queue) ?? 0) + 1);
    return totals;
  }, [model.queueItems]);

  const humanInbox = useMemo(
    () => model.queueItems.filter((q) => q.queue === 'human' && q.status === 'pending'),
    [model.queueItems],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const order: Record<string, number> = { 'in-progress': 0, pending: 1, done: 2 };
    return model.queueItems
      .filter((item) => {
        if (queueFilter !== 'all' && item.queue !== queueFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (!q) return true;
        const hay = [
          item.id,
          item.title,
          item.queue,
          item.type ?? '',
          item.from ?? '',
          item.threadId ?? '',
          item.audience ?? '',
          item.reason ?? '',
          ...item.targetSlices,
          ...item.targetLibraries,
          ...item.relatedUseCases,
          item.summarySection,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || (a.id < b.id ? 1 : -1));
  }, [model.queueItems, queueFilter, statusFilter, searchQuery]);

  const activeItem = useMemo(() => {
    if (selectedWorkOrderId) {
      const exact =
        model.queueItems.find((w) => itemKey(w) === selectedWorkOrderId) ??
        model.queueItems.find((w) => w.id === selectedWorkOrderId);
      if (exact) return exact;
    }
    return filteredItems[0] ?? null;
  }, [model.queueItems, filteredItems, selectedWorkOrderId]);

  const threadItems = useMemo(() => {
    if (!activeItem?.threadId) return [];
    return model.queueItems
      .filter((q) => q.threadId === activeItem.threadId)
      .sort((a, b) => (a.turn ?? 0) - (b.turn ?? 0) || (a.id < b.id ? -1 : 1));
  }, [activeItem, model.queueItems]);

  const dependencyTargets = useMemo(() => {
    if (!activeItem) return [];
    return activeItem.dependsOn.map((dep) => ({
      dep,
      item: model.queueItems.find((w) => w.id === dep) ?? null,
    }));
  }, [activeItem, model.queueItems]);

  const totalAttention = humanInbox.length + flow.agents.reduce((s, a) => s + a.counts['in-progress'], 0);

  const renderEdge = (fromId: string, toId: string) => {
    const a = layout.pos.get(fromId);
    if (!a) return null;
    if (toId === 'human') {
      const x1 = a.x + NODE_W / 2;
      const y1 = a.y + NODE_H;
      const x2 = layout.width / 2;
      const y2 = layout.humanY;
      return (
        <path
          key={`${fromId}->human`}
          d={`M ${x1} ${y1} C ${x1} ${y1 + 30}, ${x2} ${y2 - 30}, ${x2} ${y2}`}
          fill="none"
          stroke="var(--error)"
          strokeOpacity={0.55}
          strokeWidth={1.3}
          strokeDasharray="4 3"
          markerEnd="url(#flow-arrow-human)"
        />
      );
    }
    const b = layout.pos.get(toId);
    if (!b) return null;
    const forward = (layout.depth.get(toId) ?? 0) > (layout.depth.get(fromId) ?? 0);
    if (forward) {
      const x1 = a.x + NODE_W;
      const y1 = a.y + NODE_H / 2;
      const x2 = b.x;
      const y2 = b.y + NODE_H / 2;
      const mx = (x1 + x2) / 2;
      return (
        <path
          key={`${fromId}->${toId}`}
          d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - 2} ${y2}`}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={1.8}
          markerEnd="url(#flow-arrow)"
        />
      );
    }
    const x1 = a.x + NODE_W / 2;
    const x2 = b.x + NODE_W / 2;
    const top = Math.min(a.y, b.y);
    return (
      <path
        key={`${fromId}->${toId}`}
        d={`M ${x1} ${a.y} C ${x1} ${top - 40}, ${x2} ${top - 40}, ${x2} ${b.y - 2}`}
        fill="none"
        stroke="var(--warning)"
        strokeWidth={1.5}
        strokeDasharray="5 3"
        markerEnd="url(#flow-arrow-back)"
      />
    );
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {/* Header */}
      <div className="aq-panel" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 700 }}>Aquila Flow · Agent Pipeline &amp; Queues</div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              {flow.legacy
                ? 'agentic-development/development-queue/ · legacy 0.6 layout (synthesized cteo + human view)'
                : `${flow.configPath ?? 'agentic-development/queues/'} · preset ${flow.preset ?? 'custom'}${flow.worktree ? ` · worktree ${flow.worktree}` : ''}`}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {humanInbox.length > 0 && (
              <span className="aq-pill mono" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>
                ⚠ {humanInbox.length} Awaiting Human
              </span>
            )}
            <span className="aq-pill mono" style={{ color: 'var(--primary)' }}>
              {flow.agents.length} agents · {model.queueItems.length} messages
            </span>
            {totalAttention === 0 && (
              <span className="aq-pill mono" style={{ color: 'var(--success)' }}>
                All queues idle
              </span>
            )}
          </div>
        </div>

        {flow.legacy && (
          <div
            className="aq-card"
            style={{ borderColor: 'var(--warning)', color: 'var(--warning)', fontSize: 12.5, marginBottom: 12 }}
          >
            Deprecated Aquila 0.6 queue layout detected. Run <span className="mono">--lint</span> for the migration hint and
            follow SET-UP.md “Upgrading from 0.6 to 0.7”.
          </div>
        )}

        {/* Agent Pipeline DAG */}
        <div className="aq-card" style={{ padding: 10, background: 'var(--bg-subtle)', overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            style={{ width: '100%', minWidth: Math.min(layout.width, 640), height: 'auto', display: 'block' }}
            role="img"
            aria-label="Aquila Flow agent pipeline"
          >
            <defs>
              <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary)" />
              </marker>
              <marker id="flow-arrow-back" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warning)" />
              </marker>
              <marker id="flow-arrow-human" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--error)" />
              </marker>
            </defs>

            {flow.agents.flatMap((a) => a.canMessage.map((t) => renderEdge(a.id, t)))}

            {flow.agents.map((a) => {
              const p = layout.pos.get(a.id);
              if (!p) return null;
              const active = queueFilter === a.id;
              return (
                <g
                  key={a.id}
                  className="aq-svg-node"
                  onClick={() => setQueueFilter(active ? 'all' : a.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <title>{`${a.id} · skill ${a.skill || '—'} · trigger ${a.trigger} · can_message [${a.canMessage.join(', ')}]`}</title>
                  <rect
                    className="aq-node-box"
                    x={p.x}
                    y={p.y}
                    width={NODE_W}
                    height={NODE_H}
                    rx={9}
                    fill="var(--card)"
                    stroke={active ? 'var(--primary)' : a.usesWorktree ? 'var(--success)' : 'var(--card-border)'}
                    strokeWidth={active ? 2.4 : 1.4}
                  />
                  <text x={p.x + 12} y={p.y + 22} fill="var(--fg)" fontSize={13.5} fontWeight={700}>
                    {a.id}
                  </text>
                  <rect x={p.x + NODE_W - 88} y={p.y + 9} width={78} height={18} rx={9} fill="var(--bg-subtle)" stroke="var(--accent-indigo)" strokeWidth={1} />
                  <text x={p.x + NODE_W - 49} y={p.y + 22} fill="var(--accent-indigo)" fontSize={10} fontWeight={700} textAnchor="middle">
                    {(a.layer || 'layer?').length > 13 ? `${(a.layer || '').slice(0, 12)}…` : a.layer || 'layer?'}
                  </text>
                  <text x={p.x + 12} y={p.y + 40} fill="var(--muted)" fontSize={10.5}>
                    {a.skill || 'skill?'} · {a.trigger}
                    {a.usesWorktree ? ' · worktree' : ''}
                  </text>
                  {(['pending', 'in-progress', 'done'] as const).map((s, idx) => (
                    <g key={s}>
                      <rect
                        x={p.x + 10 + idx * 54}
                        y={p.y + 52}
                        width={50}
                        height={22}
                        rx={6}
                        fill="var(--bg-subtle)"
                        stroke={a.counts[s] > 0 ? statusColor(s) : 'var(--card-border)'}
                        strokeWidth={1}
                      />
                      <text
                        x={p.x + 35 + idx * 54}
                        y={p.y + 67}
                        fill={a.counts[s] > 0 ? statusColor(s) : 'var(--muted)'}
                        fontSize={10.5}
                        fontWeight={700}
                        textAnchor="middle"
                      >
                        {s === 'pending' ? 'P' : s === 'in-progress' ? 'IP' : 'D'} {a.counts[s]}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })}

            {/* Shared human HITL inbox */}
            <g className="aq-svg-node" onClick={() => setQueueFilter(queueFilter === 'human' ? 'all' : 'human')} style={{ cursor: 'pointer' }}>
              <title>queues/human/ — single shared HITL inbox for all agents</title>
              <rect
                className="aq-node-box"
                x={layout.width / 2 - 140}
                y={layout.humanY}
                width={280}
                height={52}
                rx={10}
                fill="var(--card)"
                stroke={queueFilter === 'human' ? 'var(--primary)' : 'var(--error)'}
                strokeWidth={queueFilter === 'human' ? 2.4 : 1.6}
              />
              <text x={layout.width / 2} y={layout.humanY + 21} fill="var(--fg)" fontSize={13} fontWeight={700} textAnchor="middle">
                human · HITL inbox
              </text>
              <text x={layout.width / 2} y={layout.humanY + 39} fill={flow.human.pending > 0 ? 'var(--error)' : 'var(--muted)'} fontSize={11} fontWeight={600} textAnchor="middle">
                {flow.human.pending} pending · {flow.human.done} done
              </text>
            </g>
            <text x={PAD} y={22} fill="var(--muted)" fontSize={10.5}>
              → can_message (forward)   ⇢ feedback loop   ┄ escalation to human · click a node to filter
            </text>
          </svg>
        </div>
      </div>

      {/* HITL Inbox */}
      {humanInbox.length > 0 && (
        <div className="aq-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>HITL Inbox · queues/human/pending/</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>
            Decisions only a human can make. Triage by audience: product (business) vs tech.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8 }}>
            {humanInbox.map((h) => (
              <button
                key={itemKey(h)}
                type="button"
                className="aq-card"
                onClick={() => onSelectWorkOrder(itemKey(h))}
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: activeItem && itemKey(activeItem) === itemKey(h) ? '1.8px solid var(--primary)' : '1px solid var(--error)',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fg)', marginBottom: 6 }}>{h.title}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="aq-pill mono" style={{ fontSize: 10.5, color: audienceColor(h.audience) }}>
                    audience: {h.audience ?? '—'}
                  </span>
                  <span className="aq-pill mono" style={{ fontSize: 10.5, color: 'var(--error)' }}>
                    {h.reason ?? 'reason?'}
                  </span>
                  {h.returnTo && (
                    <span className="aq-pill mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                      ↩ {h.returnTo}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="aq-panel" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginRight: 4 }}>Queue:</span>
        {['all', 'human', ...flow.agents.map((a) => a.id)].map((q) => {
          const active = queueFilter === q;
          const count = q === 'all' ? model.queueItems.length : queueTotals.get(q) ?? 0;
          return (
            <button
              key={q}
              type="button"
              className="aq-pill aq-pill-btn mono"
              style={active ? { borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: 700 } : undefined}
              onClick={() => setQueueFilter(q)}
            >
              {q === 'all' ? 'All' : q} ({count})
            </button>
          );
        })}
        <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, margin: '0 4px 0 10px' }}>State:</span>
        {(['all', 'pending', 'in-progress', 'done'] as const).map((s) => (
          <button
            key={s}
            type="button"
            className="aq-pill aq-pill-btn mono"
            style={statusFilter === s ? { borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: 700 } : undefined}
            onClick={() => setStatusFilter(s)}
          >
            {s}
          </button>
        ))}
        <input
          type="text"
          className="aq-input"
          placeholder="Search messages, threads, targets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: '1 1 220px', marginLeft: 8 }}
        />
      </div>

      {/* Split list + detail drawer */}
      <div className="aq-split">
        <div className="aq-panel" style={{ padding: 16 }}>
          <div style={{ display: 'grid', gap: 8 }}>
            {filteredItems.length === 0 ? (
              <div className="aq-card" style={{ color: 'var(--muted)', textAlign: 'center', padding: 24 }}>
                {model.queueItems.length === 0 ? 'No queue messages yet.' : 'No messages match the active filters.'}
              </div>
            ) : (
              filteredItems.map((item) => {
                const isSel = activeItem ? itemKey(activeItem) === itemKey(item) : false;
                return (
                  <button
                    key={itemKey(item)}
                    type="button"
                    onClick={() => onSelectWorkOrder(itemKey(item))}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fg)' }}>{item.title}</span>
                      <span className="aq-pill mono" style={{ fontSize: 10.5, color: statusColor(item.status), flexShrink: 0 }}>
                        {item.queue}/{item.status}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span className="aq-pill mono" style={{ fontSize: 10, color: typeColor(item.type) }}>
                        {item.type ?? 'untyped'}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {item.from ?? '?'} → {item.to ?? item.queue}
                      </span>
                      {item.turn !== null && item.maxTurns !== null && (
                        <span
                          className="mono"
                          style={{ fontSize: 11, color: item.turn > item.maxTurns ? 'var(--error)' : 'var(--muted)' }}
                        >
                          turn {item.turn}/{item.maxTurns}
                        </span>
                      )}
                      {item.audience && (
                        <span className="aq-pill mono" style={{ fontSize: 10, color: audienceColor(item.audience) }}>
                          {item.audience}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="aq-panel aq-sticky-side" style={{ padding: 16 }}>
          {!activeItem ? (
            <div style={{ color: 'var(--muted)', padding: 12 }}>
              Select a message to inspect its envelope, thread, and Markdown body.
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 6 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--fg)' }}>{activeItem.title}</div>
                <span className="aq-pill mono" style={{ color: statusColor(activeItem.status), flexShrink: 0 }}>
                  {activeItem.queue}/{activeItem.status}
                </span>
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 12 }}>
                {activeItem.filePath}
              </div>

              <div className="aq-card" style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 8 }}>Envelope</div>
                <div className="mono" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', fontSize: 11.5 }}>
                  <span style={{ color: 'var(--muted)' }}>type</span>
                  <span style={{ color: typeColor(activeItem.type) }}>{activeItem.type ?? '—'}</span>
                  <span style={{ color: 'var(--muted)' }}>from → to</span>
                  <span>
                    {activeItem.from ?? '?'} → {activeItem.to ?? activeItem.queue}
                  </span>
                  <span style={{ color: 'var(--muted)' }}>thread_id</span>
                  <span>{activeItem.threadId ?? '—'}</span>
                  <span style={{ color: 'var(--muted)' }}>turn / max_turns</span>
                  <span
                    style={{
                      color:
                        activeItem.turn !== null && activeItem.maxTurns !== null && activeItem.turn > activeItem.maxTurns
                          ? 'var(--error)'
                          : undefined,
                    }}
                  >
                    {activeItem.turn ?? '—'} / {activeItem.maxTurns ?? '—'}
                  </span>
                  {activeItem.createdAt && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>created_at</span>
                      <span>{activeItem.createdAt}</span>
                    </>
                  )}
                  {activeItem.audience && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>audience</span>
                      <span style={{ color: audienceColor(activeItem.audience) }}>{activeItem.audience}</span>
                    </>
                  )}
                  {activeItem.reason && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>reason</span>
                      <span style={{ color: 'var(--error)' }}>{activeItem.reason}</span>
                    </>
                  )}
                  {activeItem.returnTo && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>return_to</span>
                      <span>{activeItem.returnTo}</span>
                    </>
                  )}
                  {activeItem.resumeBranch && activeItem.resumeBranch !== 'none' && (
                    <>
                      <span style={{ color: 'var(--muted)' }}>resume_branch</span>
                      <span>{activeItem.resumeBranch}</span>
                    </>
                  )}
                </div>
              </div>

              {(activeItem.relatedPurposes.length > 0 || activeItem.relatedUseCases.length > 0) && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Related Purposes &amp; Use Cases</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeItem.relatedPurposes.map((p) => (
                      <button key={`p-${p}`} type="button" className="aq-pill aq-pill-btn" onClick={() => onOpenPurpose?.(p)}>
                        {model.purposes.find((x) => x.id === p)?.title ?? formatEntityTitle(p)} →
                      </button>
                    ))}
                    {activeItem.relatedUseCases.map((uc) => (
                      <button
                        key={`uc-${uc}`}
                        type="button"
                        className="aq-pill aq-pill-btn"
                        style={{ color: 'var(--accent-indigo)' }}
                        onClick={() => {
                          const owner = useCaseOwner.get(uc);
                          if (owner) onOpenPurpose?.(owner, uc);
                        }}
                      >
                        UC: {formatEntityTitle(uc)} →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeItem.targetSlices.length > 0 && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Target Slices</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeItem.targetSlices.map((sl) => (
                      <span key={sl} style={{ display: 'inline-flex', gap: 4 }}>
                        <button type="button" className="aq-pill aq-pill-btn" onClick={() => onOpenSlice(sl)}>
                          {getSliceDisplayTitle(sliceMap.get(sl), sl)} →
                        </button>
                        <button
                          type="button"
                          className="aq-pill aq-pill-btn mono"
                          onClick={() => onLocateSliceInTopology(sl)}
                          style={{ color: 'var(--muted)', fontSize: 10.5 }}
                        >
                          CTO Map
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {activeItem.targetLibraries.length > 0 && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Target Libraries</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeItem.targetLibraries.map((lib) => (
                      <button key={lib} type="button" className="aq-pill aq-pill-btn" onClick={() => onLocateSliceInTopology(`lib:${lib}`)}>
                        {formatEntityTitle(lib)} →
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {dependencyTargets.length > 0 && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Depends On</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {dependencyTargets.map(({ dep, item }) =>
                      item ? (
                        <button key={dep} type="button" className="aq-pill aq-pill-btn" onClick={() => onSelectWorkOrder(itemKey(item))}>
                          {item.title} ({item.queue}/{item.status}) →
                        </button>
                      ) : (
                        <span key={dep} className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
                          {dep}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              )}

              {threadItems.length > 1 && (
                <div className="aq-card" style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>Thread · {activeItem.threadId}</div>
                  <div style={{ display: 'grid', gap: 4 }}>
                    {threadItems.map((t) => (
                      <button
                        key={itemKey(t)}
                        type="button"
                        className="aq-pill aq-pill-btn mono"
                        style={{
                          justifyContent: 'flex-start',
                          fontSize: 11,
                          borderColor: itemKey(t) === itemKey(activeItem) ? 'var(--primary)' : undefined,
                        }}
                        onClick={() => onSelectWorkOrder(itemKey(t))}
                      >
                        t{t.turn ?? '?'} · {t.from ?? '?'} → {t.to ?? t.queue} · {t.type ?? '?'} ({t.status})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="aq-card" style={{ background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>
                    {showFullBody && activeItem.body ? 'Full Message' : 'Summary'}
                  </span>
                  {activeItem.body && activeItem.body.length > activeItem.summarySection.length && (
                    <button
                      type="button"
                      className="aq-btn"
                      style={{ padding: '3px 8px', fontSize: 11 }}
                      onClick={() => setShowFullBody(!showFullBody)}
                    >
                      {showFullBody ? 'Show Summary' : 'Show Full Message'}
                    </button>
                  )}
                </div>
                <MarkdownBlock
                  content={
                    showFullBody && activeItem.body
                      ? activeItem.body
                      : activeItem.summarySection || activeItem.body || ''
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

export const FlowQueuesView = ExecutionQueueView;
