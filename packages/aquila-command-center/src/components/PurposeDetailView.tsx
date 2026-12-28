import React, { useEffect, useMemo } from 'react';
import type {
  AquilaCapability,
  AquilaModel,
  AquilaPurpose,
  AquilaSlice,
  AquilaUseCase,
} from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle, truncateLabel } from '../utils/format';
import { BreadcrumbBar } from './BreadcrumbBar';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  purposeId: string;
  focusedUseCaseId?: string | null;
  onBackToList: () => void;
  onOpenPurpose: (purposeId: string, useCaseId?: string | null) => void;
  onOpenCapability: (sliceName: string, capabilitySlug: string) => void;
  onOpenSlice: (sliceName: string) => void;
}

export const PurposeDetailView: React.FC<Props> = ({
  model,
  purposeId,
  focusedUseCaseId,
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

  const useCaseById = useMemo(() => {
    const map = new Map<string, AquilaUseCase>();
    for (const p of model.purposes) {
      for (const uc of p.useCases ?? []) {
        map.set(uc.id, uc);
      }
    }
    return map;
  }, [model.purposes]);

  const purpose = purposeById.get(purposeId) ?? null;

  const personaBySlug = useMemo(
    () => new Map((model.personas ?? []).map((p) => [p.persona, p])),
    [model.personas],
  );

  useEffect(() => {
    if (!focusedUseCaseId || typeof document === 'undefined') return;
    const el = document.getElementById(`uc-${focusedUseCaseId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusedUseCaseId, purposeId]);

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

  // Collect direct use cases + descendant use cases when inspecting a parent purpose
  const effectiveUseCases = useMemo<AquilaUseCase[]>(() => {
    if (!purpose) return [];
    const collected: AquilaUseCase[] = [...(purpose.useCases ?? [])];
    const seen = new Set(collected.map((u) => u.id));
    const walk = (pid: string) => {
      const node = purposeById.get(pid);
      if (!node) return;
      for (const chId of node.children) {
        const ch = purposeById.get(chId);
        if (!ch) continue;
        for (const uc of ch.useCases ?? []) {
          if (!seen.has(uc.id)) {
            seen.add(uc.id);
            collected.push(uc);
          }
        }
        walk(chId);
      }
    };
    walk(purpose.id);
    return collected;
  }, [purpose, purposeById]);

  const effectiveUseCaseIds = useMemo(
    () => new Set(effectiveUseCases.map((u) => u.id)),
    [effectiveUseCases],
  );

  const linkedPersonas = useMemo(() => {
    const slugs = new Set<string>();
    for (const uc of effectiveUseCases) for (const s of uc.personas ?? []) slugs.add(s);
    return Array.from(slugs)
      .sort()
      .map((s) => personaBySlug.get(s))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [effectiveUseCases, personaBySlug]);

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
    const resolved = cap.resolvedPurposes ?? cap.purposes;
    return resolved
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
  const hasUseCases = effectiveUseCases.length > 0;
  const maxRowItems = Math.max(
    hasUseCases ? effectiveUseCases.length : 1,
    traceCaps.length,
    traceSlices.length,
    1,
  );
  const traceSvgHeight = Math.max(160, maxRowItems * 46 + 32);
  const hasHierarchy = Boolean(purpose.parent || siblingPurposes.length > 0 || childPurposes.length > 0);

  // Determine which capabilities in traceCaps are NOT covered by effectiveUseCases (e.g., Day-1 direct links on sibling/child leaves or own_capabilities: true)
  const capsCoveredByUseCases = new Set(
    effectiveUseCases.flatMap((u) => u.enablingCapabilities),
  );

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
        {/* Altitude 1: Purpose Header */}
        <header className="aq-doc-header">
          <div className="aq-doc-eyebrow">
            <span>Purpose</span>
            <span style={{ color: 'var(--muted)', opacity: 0.6 }}>·</span>
            <span className="aq-doc-eyebrow-slug mono">{purpose.id}</span>
            {!purpose.own_capabilities && (purpose.useCases?.length ?? 0) > 0 && (
              <span className="aq-pill mono" style={{ fontSize: 10.5, color: 'var(--primary)' }}>
                Use-Case Governed
              </span>
            )}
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
              Where this purpose sits within the product outcome tree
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

        {/* Altitude 2: Use Cases (What the App Does for Users) */}
        {hasUseCases && (
          <section className="aq-doc-section">
            <h2 className="aq-doc-h2">
              Use Cases ({effectiveUseCases.length})
            </h2>
            <p className="aq-doc-sub">
              Concrete user journeys and acceptance criteria proving this purpose is fulfilled
            </p>

            <div style={{ display: 'grid', gap: 12 }}>
              {effectiveUseCases.map((uc) => {
                const isFocused = focusedUseCaseId === uc.id;
                const ownerPurpose =
                  uc.purposeId !== purpose.id ? purposeById.get(uc.purposeId) ?? null : null;

                return (
                  <div
                    key={uc.id}
                    id={`uc-${uc.id}`}
                    className="aq-card"
                    style={{
                      padding: '14px 16px',
                      borderColor: isFocused ? 'var(--primary)' : undefined,
                      boxShadow: isFocused ? '0 0 0 1px var(--primary)' : undefined,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--fg)' }}>
                          {uc.title}
                        </span>
                        <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                          {uc.id}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {uc.actor && (
                          <span
                            className="aq-pill"
                            style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 600 }}
                          >
                            Actor: {formatEntityTitle(uc.actor)}
                          </span>
                        )}
                        {ownerPurpose && (
                          <button
                            type="button"
                            className="aq-pill aq-pill-btn"
                            style={{ fontSize: 11 }}
                            onClick={() => onOpenPurpose(ownerPurpose.id, uc.id)}
                          >
                            Sub-purpose: {ownerPurpose.title} →
                          </button>
                        )}
                      </div>
                    </div>

                    {uc.summary && (
                      <p
                        style={{
                          margin: '7px 0 0',
                          fontSize: 13.5,
                          color: 'var(--fg)',
                          opacity: 0.92,
                          lineHeight: 1.5,
                        }}
                      >
                        {uc.summary}
                      </p>
                    )}

                    {uc.acceptance.length > 0 && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '9px 12px',
                          borderRadius: 7,
                          background: 'var(--bg-subtle)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            color: 'var(--muted)',
                            marginBottom: 6,
                          }}
                        >
                          Acceptance Criteria
                        </div>
                        <ul
                          style={{
                            margin: 0,
                            paddingLeft: 18,
                            display: 'grid',
                            gap: 4,
                            fontSize: 12.5,
                            lineHeight: 1.45,
                          }}
                        >
                          {uc.acceptance.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(uc.personas ?? []).length > 0 && (
                      <div
                        style={{
                          marginTop: 10,
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 6,
                          fontSize: 12,
                          color: 'var(--muted)',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>Verified by Personas:</span>
                        {(uc.personas ?? []).map((slug) => {
                          const pe = personaBySlug.get(slug);
                          return (
                            <span
                              key={slug}
                              className="aq-pill"
                              style={{ fontSize: 11.5, color: 'var(--accent-indigo)' }}
                              title={pe ? `${pe.summary} (${pe.filePath})` : slug}
                            >
                              👤 {pe ? pe.title : formatEntityTitle(slug)}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: 10,
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--muted)',
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>Enabling Capabilities:</span>
                      {uc.enablingCapabilities.length === 0 ? (
                        <span>None linked yet</span>
                      ) : (
                        uc.enablingCapabilities.map((capRef) => {
                          const [sl, cSlug] = capRef.split('/');
                          const capMeta = capabilityByRef.get(capRef);
                          const slMeta = sliceByName.get(sl);
                          return (
                            <button
                              key={capRef}
                              type="button"
                              className="aq-pill aq-pill-btn"
                              style={{ fontSize: 11.5 }}
                              onClick={() => {
                                if (sl && cSlug) onOpenCapability(sl, cSlug);
                              }}
                              title={`${getSliceDisplayTitle(slMeta, sl)} · ${capRef}`}
                            >
                              {capMeta ? capMeta.title : formatEntityTitle(cSlug || capRef)}{' '}
                              <span style={{ color: 'var(--muted)' }}>
                                ({getSliceDisplayTitle(slMeta, sl)})
                              </span>{' '}
                              →
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Optional Personas lens (aquila-personas/*.md) */}
        {linkedPersonas.length > 0 && (
          <section className="aq-doc-section">
            <h2 className="aq-doc-h2">Personas ({linkedPersonas.length})</h2>
            <p className="aq-doc-sub">
              Black-box personas who exercise these Use Cases (via <span className="mono">focus_use_cases</span> or
              matching <span className="mono">actor</span>)
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              {linkedPersonas.map((pe) => (
                <details key={pe.persona} className="aq-card" style={{ padding: '12px 14px' }}>
                  <summary style={{ cursor: 'pointer', listStyle: 'revert' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--fg)' }}>👤 {pe.title}</span>{' '}
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {pe.persona}
                    </span>{' '}
                    {pe.actor && (
                      <span className="aq-pill" style={{ fontSize: 11, color: 'var(--primary)' }}>
                        Actor: {formatEntityTitle(pe.actor)}
                      </span>
                    )}{' '}
                    <span className="aq-pill mono" style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                      {pe.coverage === 'focus' ? 'focus_use_cases' : pe.coverage === 'actor' ? 'actor match' : 'all use cases'}
                    </span>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4, lineHeight: 1.45 }}>{pe.summary}</div>
                  </summary>
                  {pe.profile && (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 4 }}>
                        Profile &amp; Goals
                      </div>
                      <MarkdownBlock content={pe.profile} />
                    </div>
                  )}
                  {pe.heuristics && (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 4 }}>
                        Verification Heuristics &amp; Edge Cases
                      </div>
                      <MarkdownBlock content={pe.heuristics} />
                    </div>
                  )}
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Altitude 3: Enabling Capabilities (Engineering "How") */}
        <section className="aq-doc-section">
          <h2 className="aq-doc-h2">Enabling Capabilities</h2>
          <p className="aq-doc-sub">
            Technical capabilities across domain slices that implement this product purpose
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
                const matchingUseCases = (cap?.useCases ?? [])
                  .filter((ucId) => effectiveUseCaseIds.has(ucId))
                  .map((ucId) => useCaseById.get(ucId)?.title || formatEntityTitle(ucId));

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
                        {matchingUseCases.length > 0 && (
                          <span>Use Cases: {matchingUseCases.join(', ')}</span>
                        )}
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

        {/* 4. Value Traceability Flow (4-column when Use Cases exist; 3-column on Day 1) */}
        {traceCaps.length > 0 && (
          <section className="aq-doc-section">
            <h2 className="aq-doc-h2">Value Traceability</h2>
            <p className="aq-doc-sub">
              {hasUseCases
                ? 'End-to-end map from this Purpose through its Use Cases to Capabilities and Domain Slices'
                : 'End-to-end map from this Purpose to its Capabilities and owning Domain Slices'}
            </p>

            <div
              className="aq-card"
              style={{ padding: 14, background: 'var(--bg-subtle)', overflowX: 'auto' }}
            >
              {hasUseCases ? (
                <svg
                  viewBox={`0 0 1080 ${traceSvgHeight}`}
                  style={{ width: '100%', height: 'auto', minWidth: 780, display: 'block' }}
                >
                  <defs>
                    <marker
                      id="purpose-arrow-uc"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5.5"
                      markerHeight="5.5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent-indigo)" />
                    </marker>
                    <marker
                      id="purpose-arrow-cap4"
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
                      id="purpose-arrow-slice4"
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
                      width={210}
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
                      {truncateLabel(purpose.title, 25)}
                    </text>
                  </g>

                  {/* Column 2: Use Cases */}
                  {effectiveUseCases.map((uc, ucIdx) => {
                    const ucTotalH = effectiveUseCases.length * 44 - 8;
                    const ucy = (traceSvgHeight - ucTotalH) / 2 + ucIdx * 44;
                    const isViaChild = uc.purposeId !== purpose.id;
                    const isFocused = focusedUseCaseId === uc.id;

                    return (
                      <g key={uc.id}>
                        <path
                          d={`M 220 ${traceSvgHeight / 2} C 248 ${traceSvgHeight / 2}, 248 ${ucy + 18}, 275 ${ucy + 18}`}
                          fill="none"
                          stroke="var(--accent-indigo)"
                          strokeWidth={1.5}
                          strokeDasharray={isViaChild ? '4 3' : undefined}
                          markerEnd="url(#purpose-arrow-uc)"
                        />
                        <g
                          className="aq-svg-node"
                          onClick={() => onOpenPurpose(uc.purposeId, uc.id)}
                        >
                          <title>{uc.actor ? `${uc.title} (${uc.actor})` : uc.title}</title>
                          <rect
                            className="aq-node-box"
                            x={275}
                            y={ucy}
                            width={240}
                            height={36}
                            rx={7}
                            fill="var(--card)"
                            stroke={isFocused ? 'var(--primary)' : 'var(--accent-indigo)'}
                            strokeWidth={isFocused ? 2 : 1.4}
                          />
                          <text
                            x={287}
                            y={ucy + 22}
                            fill="var(--fg)"
                            fontSize={11.8}
                            fontWeight={600}
                          >
                            {truncateLabel(uc.title, 30)}
                          </text>
                        </g>

                        {/* Edges: Use Case -> Capabilities */}
                        {uc.enablingCapabilities.map((capRef) => {
                          const capIdx = traceCaps.indexOf(capRef);
                          if (capIdx === -1) return null;
                          const capTotalH = traceCaps.length * 42 - 8;
                          const cy = (traceSvgHeight - capTotalH) / 2 + capIdx * 42 + 17;
                          return (
                            <path
                              key={`${uc.id}->${capRef}`}
                              d={`M 515 ${ucy + 18} C 542 ${ucy + 18}, 542 ${cy}, 570 ${cy}`}
                              fill="none"
                              stroke="var(--primary)"
                              strokeWidth={1.4}
                              markerEnd="url(#purpose-arrow-cap4)"
                            />
                          );
                        })}
                      </g>
                    );
                  })}

                  {/* Column 3: Capabilities */}
                  {traceCaps.map((capRef, idx) => {
                    const totalH = traceCaps.length * 42 - 8;
                    const cy = (traceSvgHeight - totalH) / 2 + idx * 42;
                    const [slicePart, capSlug] = capRef.split('/');
                    const capMeta = capabilityByRef.get(capRef);
                    const capTitle = capMeta ? capMeta.title : formatEntityTitle(capSlug || capRef);
                    const targetSliceIdx = Math.max(0, traceSlices.indexOf(slicePart));
                    const sliceTotalH = traceSlices.length * 44 - 8;
                    const sy = (traceSvgHeight - sliceTotalH) / 2 + targetSliceIdx * 44 + 18;
                    const isUncoveredDirect = !capsCoveredByUseCases.has(capRef);

                    return (
                      <g key={capRef}>
                        {isUncoveredDirect && (
                          <path
                            d={`M 220 ${traceSvgHeight / 2} C 390 ${traceSvgHeight / 2}, 390 ${cy + 17}, 570 ${cy + 17}`}
                            fill="none"
                            stroke="var(--primary)"
                            strokeWidth={1.3}
                            strokeDasharray="4 3"
                            markerEnd="url(#purpose-arrow-cap4)"
                          />
                        )}
                        <g
                          className="aq-svg-node"
                          onClick={() => {
                            if (slicePart && capSlug) onOpenCapability(slicePart, capSlug);
                          }}
                        >
                          <title>{capTitle}</title>
                          <rect
                            className="aq-node-box"
                            x={570}
                            y={cy}
                            width={245}
                            height={34}
                            rx={7}
                            fill="var(--card)"
                            stroke="var(--primary)"
                            strokeWidth={1.3}
                          />
                          <text
                            x={582}
                            y={cy + 21}
                            fill="var(--fg)"
                            fontSize={11.8}
                            fontWeight={600}
                          >
                            {truncateLabel(capTitle, 31)}
                          </text>
                        </g>
                        <path
                          d={`M 815 ${cy + 17} C 842 ${cy + 17}, 842 ${sy}, 870 ${sy}`}
                          fill="none"
                          stroke="var(--success)"
                          strokeWidth={1.5}
                          markerEnd="url(#purpose-arrow-slice4)"
                        />
                      </g>
                    );
                  })}

                  {/* Column 4: Slices */}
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
                          x={870}
                          y={sy}
                          width={200}
                          height={36}
                          rx={7}
                          fill="var(--card)"
                          stroke="var(--success)"
                          strokeWidth={1.6}
                        />
                        <text
                          x={882}
                          y={sy + 22}
                          fill="var(--fg)"
                          fontSize={11.8}
                          fontWeight={700}
                        >
                          {truncateLabel(sliceTitle, 22)} →
                        </text>
                      </g>
                    );
                  })}
                </svg>
              ) : (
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
              )}
            </div>
          </section>
        )}
      </article>
    </div>
  );
};
