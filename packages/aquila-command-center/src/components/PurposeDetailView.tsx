import React, { useMemo } from 'react';
import type { AquilaCapability, AquilaModel, AquilaPurpose, AquilaSlice } from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle, truncateLabel } from '../utils/format';
import { BreadcrumbBar } from './BreadcrumbBar';

interface Props {
  model: AquilaModel;
  purposeId: string;
  onBackToList: () => void;
  onOpenPurpose: (purposeId: string) => void;
  onOpenCapability: (sliceName: string, capabilitySlug: string) => void;
  onOpenSlice: (sliceName: string) => void;
}

export const PurposeDetailView: React.FC<Props> = ({
  model,
  purposeId,
  onBackToList,
  onOpenPurpose,
  onOpenCapability,
  onOpenSlice,
}) => {
  const purposeById = useMemo(
    () => new Map<string, AquilaPurpose>(model.purposes.map((p) => [p.id, p])),
    [model.purposes],
  );

  const sliceByName = useMemo(
    () => new Map<string, AquilaSlice>(model.slices.map((s) => [s.slice, s])),
    [model.slices],
  );

  const capabilityByRef = useMemo(() => {
    const map = new Map<string, AquilaCapability>();
    for (const s of model.slices) {
      for (const c of s.capabilities) {
        map.set(`${s.slice}/${c.capability}`, c);
      }
    }
    return map;
  }, [model.slices]);

  const purpose = purposeById.get(purposeId) ?? null;

  const parentPurpose = useMemo(
    () => (purpose?.parent ? purposeById.get(purpose.parent) ?? null : null),
    [purpose, purposeById],
  );

  const siblingPurposes = useMemo(() => {
    if (!purpose?.parent) return [];
    return model.purposes.filter((p) => p.parent === purpose.parent && p.id !== purpose.id);
  }, [purpose, model.purposes]);

  const childPurposes = useMemo(() => {
    if (!purpose) return [];
    return purpose.children
      .map((cid) => purposeById.get(cid))
      .filter((p): p is AquilaPurpose => Boolean(p));
  }, [purpose, purposeById]);

  const directCapSet = useMemo(
    () => new Set(purpose ? purpose.directCapabilities : []),
    [purpose],
  );

  const resolveSubPurposeTitlesForCap = (target: AquilaPurpose, cap: AquilaCapability): string[] => {
    if (target.children.length === 0) return [];
    const descendantSet = new Set<string>();
    const collect = (pid: string) => {
      const node = purposeById.get(pid);
      if (!node) return;
      for (const ch of node.children) {
        descendantSet.add(ch);
        collect(ch);
      }
    };
    collect(target.id);
    return cap.purposes
      .filter((pid) => descendantSet.has(pid))
      .map((pid) => purposeById.get(pid)?.title || formatEntityTitle(pid));
  };

  if (!purpose) {
    return (
      <div className="aq-doc-wrap">
        <BreadcrumbBar
          items={[
            { label: 'Purposes', onClick: onBackToList },
            { prefix: 'Purpose:', label: formatEntityTitle(purposeId) },
          ]}
          rightSlot={
            <button type="button" className="aq-btn" onClick={onBackToList}>
              ← Purpose List
            </button>
          }
        />
        <article className="aq-doc">
          <div style={{ fontWeight: 700, color: 'var(--error)', marginBottom: 6 }}>
            Purpose not found
          </div>
          <div style={{ color: 'var(--muted)' }}>
            Could not locate product purpose <code>{purposeId}</code> in scanned repository contracts.
          </div>
        </article>
      </div>
    );
  }

  const traceCaps = purpose.enablingCapabilities;
  const traceSlices = purpose.enablingSliceNames;
  const traceSvgHeight = Math.max(150, Math.max(traceCaps.length, traceSlices.length, 1) * 44 + 28);
  const hasHierarchy = Boolean(purpose.parent || siblingPurposes.length > 0 || childPurposes.length > 0);

  return (
    <div className="aq-doc-wrap">
      <BreadcrumbBar
        items={[
          { label: 'Purposes', onClick: onBackToList },
          { prefix: 'Purpose:', label: purpose.title },
        ]}
        rightSlot={
          <button type="button" className="aq-btn" onClick={onBackToList}>
            ← Purpose List
          </button>
        }
      />

      <article className="aq-doc">
        {/* Purpose Header */}
        <header className="aq-doc-header">
          <div className="aq-doc-eyebrow">
            <span>Purpose</span>
            <span style={{ color: 'var(--muted)', opacity: 0.6 }}>·</span>
            <span className="aq-doc-eyebrow-slug mono">{purpose.id}</span>
          </div>
          <h1 className="aq-doc-title">{purpose.title}</h1>
          <p className="aq-doc-lead">
            {purpose.summary || 'No summary provided for this purpose yet.'}
          </p>
        </header>

        {/* 1. Purpose Family / Hierarchy (if nested) */}
        {hasHierarchy && (
          <section className="aq-doc-section">
            <h2 className="aq-doc-h2">Purpose Hierarchy</h2>
            <p className="aq-doc-sub">
              Where this purpose sits within the product purpose tree
            </p>

            <div className="aq-family-grid">
              {purpose.parent && (
                <div className="aq-family-col">
                  <div className="aq-family-label">Parent Purpose</div>
                  <button
                    type="button"
                    className="aq-inline-link"
                    onClick={() => onOpenPurpose(purpose.parent!)}
                  >
                    {parentPurpose ? parentPurpose.title : formatEntityTitle(purpose.parent)} →
                  </button>
                  {parentPurpose?.summary && (
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, lineHeight: 1.45 }}>
                      {parentPurpose.summary}
                    </div>
                  )}
                </div>
              )}

              {siblingPurposes.length > 0 && (
                <div className="aq-family-col">
                  <div className="aq-family-label">Sibling Purposes</div>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {siblingPurposes.map((sib) => (
                      <div key={sib.id}>
                        <button
                          type="button"
                          className="aq-inline-link"
                          onClick={() => onOpenPurpose(sib.id)}
                        >
                          {sib.title} →
                        </button>
                        {sib.summary && (
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, lineHeight: 1.45 }}>
                            {sib.summary}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {childPurposes.length > 0 && (
                <div className="aq-family-col">
                  <div className="aq-family-label">Sub-Purposes</div>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {childPurposes.map((ch) => (
                      <div key={ch.id}>
                        <button
                          type="button"
                          className="aq-inline-link"
                          onClick={() => onOpenPurpose(ch.id)}
                        >
                          {ch.title} →
                        </button>
                        {ch.summary && (
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, lineHeight: 1.45 }}>
                            {ch.summary}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 2. Enabling Capabilities */}
        <section className="aq-doc-section">
          <h2 className="aq-doc-h2">Enabling Capabilities</h2>
          <p className="aq-doc-sub">
            Capabilities across domain slices that deliver this product purpose
          </p>

          {traceCaps.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              No capabilities are linked to this purpose yet.
            </div>
          ) : (
            <div className="aq-doc-list">
              {traceCaps.map((capRef) => {
                const [slicePart, capSlug] = capRef.split('/');
                const cap = capabilityByRef.get(capRef);
                const sliceMeta = sliceByName.get(slicePart);
                const capTitle = cap ? cap.title : formatEntityTitle(capSlug || capRef);
                const viaChildren = cap ? resolveSubPurposeTitlesForCap(purpose, cap) : [];

                return (
                  <div
                    key={capRef}
                    role="button"
                    tabIndex={0}
                    className="aq-doc-row"
                    onClick={() => {
                      if (slicePart && capSlug) onOpenCapability(slicePart, capSlug);
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && slicePart && capSlug) {
                        e.preventDefault();
                        onOpenCapability(slicePart, capSlug);
                      }
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="aq-doc-row-title">{capTitle}</div>
                      {cap?.summary && <div className="aq-doc-row-desc">{cap.summary}</div>}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 12,
                          marginTop: 6,
                          fontSize: 12,
                          color: 'var(--muted)',
                        }}
                      >
                        <span>
                          Slice:{' '}
                          <button
                            type="button"
                            className="aq-inline-link"
                            style={{ fontSize: 12 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenSlice(slicePart);
                            }}
                          >
                            {getSliceDisplayTitle(sliceMeta, slicePart)}
                          </button>
                        </span>
                        {viaChildren.length > 0 && (
                          <span>Sub-purpose: {viaChildren.join(', ')}</span>
                        )}
                      </div>
                    </div>

                    <span className="aq-doc-row-arrow" aria-hidden="true">
                      →
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Value Traceability Flow (Purpose -> Capabilities -> Slices) */}
        {traceCaps.length > 0 && (
          <section className="aq-doc-section">
            <h2 className="aq-doc-h2">Value Traceability</h2>
            <p className="aq-doc-sub">
              End-to-end map from this Purpose to its Capabilities and owning Domain Slices
            </p>

            <div
              className="aq-card"
              style={{ padding: 14, background: 'var(--bg-subtle)', overflowX: 'auto' }}
            >
              <svg
                viewBox={`0 0 880 ${traceSvgHeight}`}
                style={{ width: '100%', height: 'auto', minWidth: 620, display: 'block' }}
              >
                <defs>
                  <marker
                    id="purpose-arrow-cap"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary)" />
                  </marker>
                  <marker
                    id="purpose-arrow-slice"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--success)" />
                  </marker>
                </defs>

                {/* Column 1: Purpose */}
                <g>
                  <rect
                    x={10}
                    y={traceSvgHeight / 2 - 26}
                    width={240}
                    height={52}
                    rx={8}
                    fill="var(--card)"
                    stroke="var(--primary)"
                    strokeWidth={1.8}
                  />
                  <text
                    x={22}
                    y={traceSvgHeight / 2 + 4}
                    fill="var(--fg)"
                    fontSize={12.5}
                    fontWeight={700}
                  >
                    {truncateLabel(purpose.title, 29)}
                  </text>
                </g>

                {/* Column 2: Capabilities */}
                {traceCaps.map((capRef, idx) => {
                  const totalH = traceCaps.length * 42 - 8;
                  const cy = (traceSvgHeight - totalH) / 2 + idx * 42;
                  const [slicePart, capSlug] = capRef.split('/');
                  const capMeta = capabilityByRef.get(capRef);
                  const capTitle = capMeta ? capMeta.title : formatEntityTitle(capSlug || capRef);
                  const targetSliceIdx = Math.max(0, traceSlices.indexOf(slicePart));
                  const sliceTotalH = traceSlices.length * 44 - 8;
                  const sy = (traceSvgHeight - sliceTotalH) / 2 + targetSliceIdx * 44 + 18;
                  const isViaChild = purpose.children.length > 0 && !directCapSet.has(capRef);

                  return (
                    <g key={capRef}>
                      <path
                        d={`M 250 ${traceSvgHeight / 2} C 284 ${traceSvgHeight / 2}, 284 ${cy + 17}, 318 ${cy + 17}`}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth={1.5}
                        strokeDasharray={isViaChild ? '4 3' : undefined}
                        markerEnd="url(#purpose-arrow-cap)"
                      />
                      <g
                        className="aq-svg-node"
                        onClick={() => {
                          if (slicePart && capSlug) onOpenCapability(slicePart, capSlug);
                        }}
                      >
                        <title>{capTitle}</title>
                        <rect
                          className="aq-node-box"
                          x={318}
                          y={cy}
                          width={275}
                          height={34}
                          rx={7}
                          fill="var(--card)"
                          stroke="var(--primary)"
                          strokeWidth={1.3}
                        />
                        <text
                          x={330}
                          y={cy + 21}
                          fill="var(--fg)"
                          fontSize={12}
                          fontWeight={600}
                        >
                          {truncateLabel(capTitle, 35)}
                        </text>
                      </g>
                      <path
                        d={`M 593 ${cy + 17} C 626 ${cy + 17}, 626 ${sy}, 656 ${sy}`}
                        fill="none"
                        stroke="var(--success)"
                        strokeWidth={1.5}
                        markerEnd="url(#purpose-arrow-slice)"
                      />
                    </g>
                  );
                })}

                {/* Column 3: Slices */}
                {traceSlices.map((slName, idx) => {
                  const sliceTotalH = traceSlices.length * 44 - 8;
                  const sy = (traceSvgHeight - sliceTotalH) / 2 + idx * 44;
                  const sliceMeta = sliceByName.get(slName);
                  const sliceTitle = getSliceDisplayTitle(sliceMeta, slName);
                  return (
                    <g
                      key={slName}
                      className="aq-svg-node"
                      onClick={() => onOpenSlice(slName)}
                    >
                      <title>{sliceTitle}</title>
                      <rect
                        className="aq-node-box"
                        x={656}
                        y={sy}
                        width={212}
                        height={36}
                        rx={7}
                        fill="var(--card)"
                        stroke="var(--success)"
                        strokeWidth={1.6}
                      />
                      <text
                        x={668}
                        y={sy + 22}
                        fill="var(--fg)"
                        fontSize={12}
                        fontWeight={700}
                      >
                        {truncateLabel(sliceTitle, 24)} →
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>
        )}
      </article>
    </div>
  );
};
