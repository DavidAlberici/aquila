import React, { useMemo, useState } from 'react';
import type { AquilaModel, AquilaUseCase } from '../types/aquila';
import { computeTopologyLayout, type TopologyNodeKind } from '../utils/layoutTopology';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onSelectPurpose: (purposeId: string, useCaseId?: string | null) => void;
  onOpenSlicePage: (sliceName: string) => void;
  onOpenCapabilityPage: (sliceName: string, capabilitySlug: string) => void;
}

function accentForKind(kind: TopologyNodeKind): string {
  switch (kind) {
    case 'host':
      return 'var(--fg)';
    case 'entry':
      return 'var(--accent-indigo)';
    case 'stage':
      return 'var(--primary)';
    case 'domain':
      return 'var(--accent-violet)';
    case 'foundation':
      return 'var(--success)';
    case 'library':
      return 'var(--warning)';
  }
}

export const CtoTopologyDashboard: React.FC<Props> = ({
  model,
  selectedNodeId,
  onSelectNode,
  onSelectPurpose,
  onOpenSlicePage,
  onOpenCapabilityPage,
}) => {
  const purposeById = useMemo(
    () => new Map(model.purposes.map((p) => [p.id, p])),
    [model.purposes],
  );
  const useCaseById = useMemo(() => {
    const map = new Map<string, AquilaUseCase>();
    for (const p of model.purposes) {
      for (const uc of p.useCases ?? []) {
        map.set(uc.id, uc);
      }
    }
    return map;
  }, [model.purposes]);
  const [includeHostGlue, setIncludeHostGlue] = useState<boolean>(Boolean(model.hostGlue));
  const [showAllEdges, setShowAllEdges] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [drawerTab, setDrawerTab] = useState<'overview' | 'capabilities' | 'database'>('overview');

  const layout = useMemo(
    () => computeTopologyLayout(model, includeHostGlue),
    [model, includeHostGlue],
  );

  const nodeById = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  const activeNode = selectedNodeId ? nodeById.get(selectedNodeId) ?? null : null;

  const { outgoingSliceSet, outgoingLibSet, incomingCallerSet } = useMemo(() => {
    if (!activeNode) {
      return {
        outgoingSliceSet: new Set<string>(),
        outgoingLibSet: new Set<string>(),
        incomingCallerSet: new Set<string>(),
      };
    }
    const outSlice = new Set<string>();
    const outLib = new Set<string>();
    const inCallers = new Set<string>();

    for (const e of layout.edges) {
      if (e.from === activeNode.id) {
        if (e.type === 'lib') outLib.add(e.to);
        else outSlice.add(e.to);
      }
      if (e.to === activeNode.id) {
        inCallers.add(e.from);
      }
    }
    return { outgoingSliceSet: outSlice, outgoingLibSet: outLib, incomingCallerSet: inCallers };
  }, [activeNode, layout.edges]);

  const matchingSearchIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const matched = new Set<string>();
    for (const s of model.slices) {
      const hay = [
        s.slice,
        s.db_prefix || '',
        s.summary,
        ...s.exports,
        ...s.routes,
        ...s.dbTables.map((t) => t.name),
      ]
        .join(' ')
        .toLowerCase();
      if (hay.includes(q)) matched.add(s.slice);
    }
    for (const l of model.libraries) {
      const hay = [l.library, l.scope, l.summary, ...l.exports].join(' ').toLowerCase();
      if (hay.includes(q)) matched.add(`lib:${l.library}`);
    }
    if (model.hostGlue && 'host shell glue app.tsx routes'.includes(q)) {
      matched.add('__host_shell__');
    }
    return matched;
  }, [searchQuery, model]);

  const selectedSlice = useMemo(
    () => (selectedNodeId && !selectedNodeId.startsWith('lib:') && selectedNodeId !== '__host_shell__'
      ? model.slices.find((s) => s.slice === selectedNodeId) ?? null
      : null),
    [selectedNodeId, model.slices],
  );

  const selectedLibrary = useMemo(
    () => (selectedNodeId && selectedNodeId.startsWith('lib:')
      ? model.libraries.find((l) => `lib:${l.library}` === selectedNodeId) ?? null
      : null),
    [selectedNodeId, model.libraries],
  );

  const isHostSelected = selectedNodeId === '__host_shell__' && model.hostGlue !== null;

  return (
    <div className="aq-split">
      {/* LEFT: Interactive SVG Topology Canvas */}
      <div className="aq-panel" style={{ padding: 14 }}>
        {/* Canvas Toolbar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            paddingBottom: 10,
            marginBottom: 10,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="aq-input"
              placeholder="Search slice, db_prefix, symbol..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: 210 }}
            />
            {model.hostGlue && (
              <button
                type="button"
                className={`aq-btn ${includeHostGlue ? 'active' : ''}`}
                onClick={() => {
                  if (includeHostGlue && selectedNodeId === '__host_shell__') onSelectNode(null);
                  setIncludeHostGlue(!includeHostGlue);
                }}
              >
                Host Glue
              </button>
            )}
            <button
              type="button"
              className={`aq-btn ${showAllEdges ? 'active' : ''}`}
              onClick={() => setShowAllEdges(!showAllEdges)}
            >
              All Edges
            </button>
            {selectedNodeId && (
              <button type="button" className="aq-btn" onClick={() => onSelectNode(null)}>
                Reset Focus
              </button>
            )}
          </div>

          {/* Edge Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: 'var(--muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--primary)' }} />
              Calls
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--success)' }} />
              Called By
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--warning)' }} />
              Uses Lib
            </span>
          </div>
        </div>

        {/* SVG Graph */}
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            style={{ width: '100%', height: 'auto', minWidth: 680, display: 'block', userSelect: 'none' }}
          >
            <defs>
              <marker
                id="aq-arrow-call"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary)" />
              </marker>
              <marker
                id="aq-arrow-caller"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--success)" />
              </marker>
              <marker
                id="aq-arrow-lib"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--warning)" />
              </marker>
            </defs>

            {/* Clickable Canvas Background */}
            <rect
              x={0}
              y={0}
              width={layout.width}
              height={layout.height}
              fill="transparent"
              onClick={() => onSelectNode(null)}
            />

            {/* Horizontal Libraries Dashed Divider */}
            {layout.librarySeparatorY !== null && (
              <g>
                <line
                  x1={18}
                  y1={layout.librarySeparatorY}
                  x2={layout.width - 18}
                  y2={layout.librarySeparatorY}
                  stroke="var(--card-border)"
                  strokeDasharray="5 5"
                  strokeWidth={1.1}
                />
                <text
                  x={layout.width / 2}
                  y={layout.librarySeparatorY + 13}
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontSize={11}
                  className="mono"
                >
                  HORIZONTAL LIBRARIES (aquila-libraries/ · zero domain logic · zero slice imports)
                </text>
              </g>
            )}

            {/* Dependency Edges */}
            <g>
              {layout.edges.map((edge) => {
                const src = nodeById.get(edge.from);
                const dst = nodeById.get(edge.to);
                if (!src || !dst) return null;

                // Hide host shell fan-out unless host shell itself is selected
                if (edge.type === 'host' && selectedNodeId !== '__host_shell__') return null;

                const isOutgoing = Boolean(activeNode && edge.from === activeNode.id);
                const isIncoming = Boolean(activeNode && edge.to === activeNode.id);
                const isFocused = isOutgoing || isIncoming;

                if (activeNode && !isFocused && !showAllEdges) return null;

                const x1 = src.x + src.w / 2;
                const y1 = src.y + (dst.y > src.y ? src.h : dst.y < src.y ? 0 : src.h / 2);
                const x2 = dst.x + dst.w / 2;
                const y2 = dst.y + (dst.y > src.y ? 0 : dst.y < src.y ? dst.h : dst.h / 2);

                let d: string;
                if (src.y === dst.y) {
                  const arcY = src.y - 18;
                  d = `M ${x1} ${src.y} Q ${(x1 + x2) / 2} ${arcY} ${x2} ${dst.y}`;
                } else {
                  const midY = (y1 + y2) / 2;
                  d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
                }

                let stroke = edge.type === 'lib' ? 'var(--warning)' : 'var(--card-border)';
                let strokeWidth = 1.15;
                let opacity = activeNode ? 0.14 : 0.48;
                let markerEnd: string | undefined;
                let className = '';

                if (isOutgoing) {
                  stroke = edge.type === 'lib' ? 'var(--warning)' : 'var(--primary)';
                  strokeWidth = 2.0;
                  opacity = 1;
                  markerEnd = edge.type === 'lib' ? 'url(#aq-arrow-lib)' : 'url(#aq-arrow-call)';
                  className = 'aq-edge-animated';
                } else if (isIncoming) {
                  stroke = 'var(--success)';
                  strokeWidth = 1.85;
                  opacity = 1;
                  markerEnd = 'url(#aq-arrow-caller)';
                  className = 'aq-edge-animated';
                }

                return (
                  <path
                    key={edge.key}
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    opacity={opacity}
                    markerEnd={markerEnd}
                    className={className}
                    style={{ pointerEvents: 'none' }}
                  />
                );
              })}
            </g>

            {/* Nodes */}
            <g>
              {layout.nodes.map((node) => {
                const isSelected = Boolean(activeNode && activeNode.id === node.id);
                const isOutSlice = outgoingSliceSet.has(node.id);
                const isOutLib = outgoingLibSet.has(node.id);
                const isCaller = incomingCallerSet.has(node.id);
                const isConnected = !activeNode || isSelected || isOutSlice || isOutLib || isCaller;
                const matchesSearch = !matchingSearchIds || matchingSearchIds.has(node.id);

                let opacity = 1;
                if (!matchesSearch) opacity = 0.2;
                else if (!isConnected) opacity = 0.28;

                let stroke = 'var(--card-border)';
                let strokeWidth = 1.3;
                if (isSelected) {
                  stroke = accentForKind(node.kind);
                  strokeWidth = 2.4;
                } else if (isOutSlice) {
                  stroke = 'var(--primary)';
                  strokeWidth = 1.8;
                } else if (isOutLib) {
                  stroke = 'var(--warning)';
                  strokeWidth = 1.8;
                } else if (isCaller) {
                  stroke = 'var(--success)';
                  strokeWidth = 1.8;
                }

                return (
                  <g
                    key={node.id}
                    className="aq-svg-node"
                    style={{ opacity }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectNode(selectedNodeId === node.id ? null : node.id);
                    }}
                  >
                    <rect
                      className="aq-node-box"
                      x={node.x}
                      y={node.y}
                      width={node.w}
                      height={node.h}
                      rx={7}
                      fill="var(--card)"
                      stroke={stroke}
                      strokeWidth={strokeWidth}
                    />
                    {/* Left Accent Bar */}
                    <rect
                      x={node.x}
                      y={node.y + 6}
                      width={4}
                      height={node.h - 12}
                      rx={2}
                      fill={accentForKind(node.kind)}
                    />
                    {/* Title */}
                    <text
                      x={node.x + 13}
                      y={node.y + 21}
                      fill="var(--fg)"
                      fontSize={13}
                      fontWeight={700}
                      className={node.kind === 'host' ? '' : 'mono'}
                    >
                      {node.label}
                    </text>
                    {/* Active -plan.md lock indicator */}
                    {node.activePlan && (
                      <text
                        x={node.x + node.w - 10}
                        y={node.y + 20}
                        textAnchor="end"
                        fill="var(--warning)"
                        fontSize={10.5}
                        fontWeight={700}
                        className="mono"
                      >
                        PLAN LOCK
                      </text>
                    )}
                    {/* Subtitle: db_prefix + route/meta */}
                    <text
                      x={node.x + 13}
                      y={node.y + 39}
                      fill="var(--muted)"
                      fontSize={11.5}
                      className="mono"
                    >
                      {node.badge} · {node.subBadge}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Bottom Quick Relationship Strip */}
        <div
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 12,
          }}
        >
          {!activeNode ? (
            <span style={{ color: 'var(--muted)' }}>
              Click any <strong>Slice</strong>, <strong>Stage</strong>, <strong>Library</strong>, or{' '}
              <strong>Host Glue</strong> box above to animate its live call boundaries and open its full contract.
            </span>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }} className="mono">
              <span>
                <strong style={{ color: 'var(--primary)' }}>calls:</strong>{' '}
                {Array.from(outgoingSliceSet).join(', ') || 'none'}
              </span>
              <span>
                <strong style={{ color: 'var(--warning)' }}>libs:</strong>{' '}
                {Array.from(outgoingLibSet)
                  .map((x) => x.replace(/^lib:/, ''))
                  .join(', ') || 'none'}
              </span>
              <span>
                <strong style={{ color: 'var(--success)' }}>used by:</strong>{' '}
                {Array.from(incomingCallerSet)
                  .map((x) => (x === '__host_shell__' ? 'Host Glue' : x.replace(/^lib:/, '')))
                  .join(', ') || 'entry'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Contract Specification Inspector */}
      <div className="aq-panel" style={{ padding: 16 }}>
        {!selectedSlice && !selectedLibrary && !isHostSelected && (
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
              Aquila CTO Topology Inspector
            </div>
            <p style={{ color: 'var(--muted)', margin: '0 0 12px', fontSize: 13 }}>
              Select any box in the topology graph to inspect its YAML frontmatter contract, exported symbols,
              isolated PostgreSQL schema, and capabilities.
            </p>
            <div style={{ display: 'grid', gap: 8 }}>
              <div className="aq-card">
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Strict Black-Box Boundaries</div>
                <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                  Every stateful slice owns an isolated <code>^[a-z]&#123;5&#125;_$</code> database namespace and
                  communicates strictly via declared <code>calls: [&#123; slice, symbols &#125;]</code> barrels.
                </div>
              </div>
              {model.meta.stackSummary && (
                <div className="aq-card">
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>Project Stack Adapter</div>
                  <MarkdownBlock content={model.meta.stackSummary} />
                </div>
              )}
            </div>
          </div>
        )}

        {isHostSelected && model.hostGlue && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 700 }}>Host Shell &amp; Glue</span>
              <span className="aq-pill mono">{model.hostGlue.routes.length} routes</span>
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 4, marginBottom: 12 }}>
              {model.hostGlue.appFilePath}
            </div>
            <div className="aq-card" style={{ marginBottom: 10 }}>
              <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 12.5 }}>Mounted Application Routes</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {model.hostGlue.routes.map((r) => (
                  <span key={r} className="aq-pill mono">
                    {r}
                  </span>
                ))}
              </div>
            </div>
            <div className="aq-card">
              <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 12.5 }}>Mounted Vertical Slices</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {model.hostGlue.mountedSlices.map((sl) => (
                  <button
                    key={sl}
                    type="button"
                    className="aq-pill aq-pill-btn mono"
                    onClick={() => onSelectNode(sl)}
                  >
                    @slices/{sl} →
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedSlice && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: 16, fontWeight: 700 }}>
                {selectedSlice.slice}
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="aq-pill mono">
                  {selectedSlice.db_prefix ? `db: ${selectedSlice.db_prefix}` : 'stateless'}
                </span>
                <span className="aq-pill mono">{selectedSlice.policy.preset}</span>
                <button
                  type="button"
                  className="aq-pill aq-pill-btn"
                  style={{ color: 'var(--primary)' }}
                  onClick={() => onOpenSlicePage(selectedSlice.slice)}
                >
                  Slice Page →
                </button>
              </div>
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3, marginBottom: 10 }}>
              {selectedSlice.filePath}
            </div>
            <p style={{ margin: '0 0 12px', color: 'var(--fg)', fontSize: 13 }}>{selectedSlice.summary}</p>

            {/* Inspector Sub-Tabs */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
              <button
                type="button"
                className={`aq-btn ${drawerTab === 'overview' ? 'active' : ''}`}
                onClick={() => setDrawerTab('overview')}
              >
                Overview &amp; Calls
              </button>
              <button
                type="button"
                className={`aq-btn ${drawerTab === 'capabilities' ? 'active' : ''}`}
                onClick={() => setDrawerTab('capabilities')}
              >
                Capabilities ({selectedSlice.capabilities.length})
              </button>
              <button
                type="button"
                className={`aq-btn ${drawerTab === 'database' ? 'active' : ''}`}
                onClick={() => setDrawerTab('database')}
              >
                DB ({selectedSlice.dbTables.length}) &amp; NFR
              </button>
            </div>

            {drawerTab === 'overview' && (
              <div style={{ display: 'grid', gap: 10 }}>
                {selectedSlice.routes.length > 0 && (
                  <div className="aq-card">
                    <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Routes</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {selectedSlice.routes.map((r) => (
                        <span key={r} className="aq-pill mono">
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="aq-card">
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>
                    Public Barrel Exports (<code>index.ts</code>)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedSlice.exports.length > 0 ? (
                      selectedSlice.exports.map((sym) => (
                        <span key={sym} className="aq-pill mono" style={{ color: 'var(--code-fg)' }}>
                          {sym}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>None</span>
                    )}
                  </div>
                </div>

                <div className="aq-card">
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6, color: 'var(--primary)' }}>
                    Declared Slice Calls ({selectedSlice.calls.length})
                  </div>
                  {selectedSlice.calls.length === 0 ? (
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>Zero cross-slice dependencies.</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 6 }}>
                      {selectedSlice.calls.map((c) => (
                        <div
                          key={c.slice}
                          style={{
                            padding: '6px 8px',
                            borderRadius: 6,
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <button
                            type="button"
                            className="aq-pill aq-pill-btn mono"
                            onClick={() => onSelectNode(c.slice)}
                            style={{ marginBottom: c.symbols.length ? 5 : 0 }}
                          >
                            {c.slice} →
                          </button>
                          {c.symbols.length > 0 && (
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                              imports: {c.symbols.join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedSlice.libraries.length > 0 && (
                  <div className="aq-card">
                    <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6, color: 'var(--warning)' }}>
                      Horizontal Libraries
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {selectedSlice.libraries.map((lib) => (
                        <button
                          key={lib}
                          type="button"
                          className="aq-pill aq-pill-btn mono"
                          onClick={() => onSelectNode(`lib:${lib}`)}
                        >
                          lib:{lib} →
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="aq-card">
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Domain &amp; Intent</div>
                  <MarkdownBlock content={selectedSlice.domain} />
                </div>
              </div>
            )}

            {drawerTab === 'capabilities' && (
              <div style={{ display: 'grid', gap: 10 }}>
                {selectedSlice.capabilities.map((cap) => (
                  <div key={cap.capability} className="aq-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{cap.title}</div>
                      <button
                        type="button"
                        className="aq-pill aq-pill-btn"
                        style={{ color: 'var(--primary)', flexShrink: 0 }}
                        onClick={() => onOpenCapabilityPage(selectedSlice.slice, cap.capability)}
                      >
                        Full Spec →
                      </button>
                    </div>
                    <div className="mono" style={{ fontSize: 11.5, color: 'var(--primary)', marginBottom: 6 }}>
                      {cap.capability}
                    </div>
                    <p style={{ margin: '0 0 8px', color: 'var(--muted)', fontSize: 12.5 }}>{cap.summary}</p>
                    {(cap.useCases?.length ?? 0) > 0 && (
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                          Fulfills Use Cases:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {(cap.useCases ?? []).map((ucId) => {
                            const uc = useCaseById.get(ucId);
                            return (
                              <button
                                key={ucId}
                                type="button"
                                className="aq-pill aq-pill-btn"
                                onClick={() => {
                                  if (uc) onSelectPurpose(uc.purposeId, uc.id);
                                }}
                                title={uc ? `${uc.purposeId} / ${uc.id}` : ucId}
                              >
                                ✦ {uc ? uc.title : ucId}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {cap.purposes.length > 0 && (
                      <div style={{ marginBottom: 8 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                          Fulfills Product Purposes:
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {cap.purposes.map((purposeId) => {
                            const p = purposeById.get(purposeId);
                            return (
                              <button
                                key={purposeId}
                                type="button"
                                className="aq-pill aq-pill-btn"
                                onClick={() => onSelectPurpose(purposeId)}
                                title={`slug: ${purposeId}`}
                              >
                                🎯 {p ? p.title : purposeId}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {cap.rulesAndEdgeCases && (
                      <details style={{ marginTop: 6 }}>
                        <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                          Rules &amp; Edge Cases
                        </summary>
                        <div style={{ marginTop: 6 }}>
                          <MarkdownBlock content={cap.rulesAndEdgeCases} />
                        </div>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}

            {drawerTab === 'database' && (
              <div style={{ display: 'grid', gap: 10 }}>
                {selectedSlice.dbTables.length === 0 ? (
                  <div className="aq-card" style={{ color: 'var(--muted)' }}>
                    Stateless slice (<code>db_prefix: null</code>) — owns zero database tables.
                  </div>
                ) : (
                  selectedSlice.dbTables.map((tbl) => (
                    <div key={tbl.name} className="aq-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span className="mono" style={{ fontWeight: 700, color: 'var(--success)' }}>
                          {tbl.name}
                        </span>
                        <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                          {tbl.columns.length} cols
                        </span>
                      </div>
                      <div style={{ display: 'grid', gap: 4 }}>
                        {tbl.columns.map((col) => (
                          <div
                            key={col.name}
                            style={{
                              fontSize: 11.5,
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: 8,
                              paddingBottom: 3,
                              borderBottom: '1px dashed var(--border)',
                            }}
                          >
                            <span className="mono" style={{ fontWeight: 600 }}>
                              {col.name}
                            </span>
                            <span className="mono" style={{ color: 'var(--muted)', textAlign: 'right' }}>
                              {col.type}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
                <div className="aq-card">
                  <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Non-Functional Requirements</div>
                  <MarkdownBlock content={selectedSlice.nfr} />
                </div>
              </div>
            )}
          </div>
        )}

        {selectedLibrary && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className="mono" style={{ fontSize: 16, fontWeight: 700 }}>
                {selectedLibrary.library}
              </span>
              <span className="aq-pill mono" style={{ color: 'var(--warning)' }}>
                lib · {selectedLibrary.scope}
              </span>
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3, marginBottom: 10 }}>
              {selectedLibrary.filePath}
            </div>
            <p style={{ margin: '0 0 12px', fontSize: 13 }}>{selectedLibrary.summary}</p>

            <div style={{ display: 'grid', gap: 10 }}>
              <div className="aq-card">
                <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Exports</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {selectedLibrary.exports.map((ex) => (
                    <span key={ex} className="aq-pill mono" style={{ color: 'var(--code-fg)' }}>
                      {ex}
                    </span>
                  ))}
                </div>
              </div>
              <div className="aq-card">
                <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Purpose</div>
                <MarkdownBlock content={selectedLibrary.purpose} />
              </div>
              <div className="aq-card">
                <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6 }}>Exposed API &amp; Usage</div>
                <MarkdownBlock content={selectedLibrary.api} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
