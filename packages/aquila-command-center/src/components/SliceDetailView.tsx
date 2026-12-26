import React, { useMemo } from 'react';
import type {
  AquilaLibrary,
  AquilaModel,
  AquilaPurpose,
  AquilaSlice,
  AquilaUseCase,
} from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle } from '../utils/format';
import type { DetailSubView } from '../utils/navigation';
import { BreadcrumbBar } from './BreadcrumbBar';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  sliceName: string;
  subView: DetailSubView;
  onChangeSubView: (subView: DetailSubView) => void;
  onOpenSlice: (sliceName: string, subView?: DetailSubView) => void;
  onOpenCapability: (sliceName: string, capabilitySlug: string, subView?: DetailSubView) => void;
  onOpenPurpose: (purposeId: string, useCaseId?: string | null) => void;
  onNavigateCto: (nodeId?: string | null) => void;
}

export const SliceDetailView: React.FC<Props> = ({
  model,
  sliceName,
  subView,
  onChangeSubView,
  onOpenSlice,
  onOpenCapability,
  onOpenPurpose,
  onNavigateCto,
}) => {
  const sliceByName = useMemo(
    () => new Map<string, AquilaSlice>(model.slices.map((s) => [s.slice, s])),
    [model.slices],
  );
  const libByName = useMemo(
    () => new Map<string, AquilaLibrary>(model.libraries.map((l) => [l.library, l])),
    [model.libraries],
  );
  const purposeById = useMemo(
    () => new Map<string, AquilaPurpose>(model.purposes.map((p) => [p.id, p])),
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

  const slice = sliceByName.get(sliceName) ?? null;

  // Family: Parent, Siblings (same parent), and Children
  const parentSlice = useMemo(
    () => (slice?.parent ? sliceByName.get(slice.parent) ?? null : null),
    [slice, sliceByName],
  );

  const siblingSlices = useMemo(() => {
    if (!slice?.parent) return [];
    return model.slices.filter((s) => s.parent === slice.parent && s.slice !== slice.slice);
  }, [slice, model.slices]);

  const childSlices = useMemo(() => {
    if (!slice) return [];
    return slice.children.map((name) => ({
      name,
      slice: sliceByName.get(name) ?? null,
    }));
  }, [slice, sliceByName]);

  // Outgoing & Incoming Slice Calls
  const outgoingConnections = useMemo(() => {
    if (!slice) return [];
    return slice.calls
      .map((c) => ({
        sliceName: c.slice,
        target: sliceByName.get(c.slice) ?? null,
        symbols: c.symbols,
      }))
      .sort((a, b) => b.symbols.length - a.symbols.length || a.sliceName.localeCompare(b.sliceName));
  }, [slice, sliceByName]);

  const incomingConnections = useMemo(() => {
    if (!slice) return [];
    const callers: {
      sliceName: string;
      caller: AquilaSlice;
      symbols: string[];
    }[] = [];
    for (const other of model.slices) {
      if (other.slice === slice.slice) continue;
      const ref = other.calls.find((c) => c.slice === slice.slice);
      if (ref) {
        callers.push({
          sliceName: other.slice,
          caller: other,
          symbols: ref.symbols,
        });
      }
    }
    return callers.sort(
      (a, b) => b.symbols.length - a.symbols.length || a.sliceName.localeCompare(b.sliceName),
    );
  }, [slice, model.slices]);

  const isMountedInHostGlue = useMemo(
    () => Boolean(slice && model.hostGlue?.mountedSlices.includes(slice.slice)),
    [slice, model.hostGlue],
  );

  // Unique product purposes (and use cases) enabled by this slice's capabilities
  const slicePurposes = useMemo(() => {
    if (!slice) return [];
    const seen = new Map<
      string,
      { id: string; purpose: AquilaPurpose | undefined; useCases: AquilaUseCase[] }
    >();
    for (const cap of slice.capabilities) {
      const resolved = cap.resolvedPurposes ?? cap.purposes;
      for (const pid of resolved) {
        if (!seen.has(pid)) {
          seen.set(pid, { id: pid, purpose: purposeById.get(pid), useCases: [] });
        }
      }
      for (const ucId of cap.useCases ?? []) {
        const uc = useCaseById.get(ucId);
        if (!uc) continue;
        if (!seen.has(uc.purposeId)) {
          seen.set(uc.purposeId, {
            id: uc.purposeId,
            purpose: purposeById.get(uc.purposeId),
            useCases: [],
          });
        }
        const entry = seen.get(uc.purposeId)!;
        if (!entry.useCases.some((u) => u.id === uc.id)) {
          entry.useCases.push(uc);
        }
      }
    }
    return Array.from(seen.values());
  }, [slice, purposeById, useCaseById]);

  if (!slice) {
    return (
      <div className="aq-doc-wrap">
        <BreadcrumbBar
          items={[
            { label: 'CTO', onClick: () => onNavigateCto(null) },
            { prefix: 'Slice:', label: formatEntityTitle(sliceName) },
          ]}
        />
        <article className="aq-doc">
          <div style={{ fontWeight: 700, color: 'var(--error)', marginBottom: 6 }}>
            Slice not found
          </div>
          <div style={{ color: 'var(--muted)' }}>
            Could not locate slice <code>{sliceName}</code> in scanned repository contracts.
          </div>
        </article>
      </div>
    );
  }

  const displayTitle = getSliceDisplayTitle(slice);
  const hasFamily = Boolean(slice.parent || siblingSlices.length > 0 || childSlices.length > 0);

  return (
    <div className="aq-doc-wrap">
      <BreadcrumbBar
        items={[
          { label: 'CTO', onClick: () => onNavigateCto(slice.slice) },
          { prefix: 'Slice:', label: displayTitle },
        ]}
        rightSlot={
          <div className="aq-segmented" role="tablist" aria-label="Slice View Mode">
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'overview'}
              className={`aq-segmented-btn ${subView === 'overview' ? 'active' : ''}`}
              onClick={() => onChangeSubView('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'internals'}
              className={`aq-segmented-btn ${subView === 'internals' ? 'active' : ''}`}
              onClick={() => onChangeSubView('internals')}
            >
              Internals
            </button>
          </div>
        }
      />

      <article className="aq-doc">
        {/* Slice Identity & Basics */}
        <header className="aq-doc-header">
          <div className="aq-doc-eyebrow" style={{ color: 'var(--success)' }}>
            <span>Slice</span>
            <span style={{ color: 'var(--muted)', opacity: 0.6 }}>·</span>
            <span className="aq-doc-eyebrow-slug mono">{slice.slice}</span>
            {slice.activePlan && (
              <span className="aq-pill mono" style={{ color: 'var(--warning)', fontSize: 10.5 }}>
                Active Plan (-plan.md)
              </span>
            )}
          </div>
          <h1 className="aq-doc-title">{displayTitle}</h1>
          <p className="aq-doc-lead">{slice.summary || 'No summary specified.'}</p>

          {slice.domain && slice.domain.trim() !== slice.summary.trim() && (
            <div className="aq-doc-domain">
              <MarkdownBlock content={slice.domain} />
            </div>
          )}
        </header>

        {/* ===================================================================
            OVERVIEW: Clean Informational Reading Flow
           =================================================================== */}
        {subView === 'overview' && (
          <>
            {/* 1. Capabilities */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Capabilities</h2>
              <p className="aq-doc-sub">
                Behaviors and entrypoints exposed by {displayTitle}
              </p>

              {slice.capabilities.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  No direct capabilities declared on this slice
                  {childSlices.length > 0 ? ' — capabilities are owned by its child slices below.' : '.'}
                </div>
              ) : (
                <div className="aq-doc-list">
                  {slice.capabilities.map((cap) => (
                    <button
                      key={cap.capability}
                      type="button"
                      className="aq-doc-row"
                      onClick={() => onOpenCapability(slice.slice, cap.capability, 'overview')}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="aq-doc-row-title">{cap.title}</div>
                        {cap.summary && <div className="aq-doc-row-desc">{cap.summary}</div>}
                      </div>
                      <span className="aq-doc-row-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 2. Family (Parent, Siblings, Children) */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Family</h2>
              <p className="aq-doc-sub">
                Direct slice lineage where communication is permitted (parent, siblings, and children)
              </p>

              {!hasFamily ? (
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  Standalone top-level slice (no parent, sibling, or child slices).
                </div>
              ) : (
                <div className="aq-family-grid">
                  {/* Parent */}
                  <div className="aq-family-col">
                    <div className="aq-family-label">Parent Slice</div>
                    {!slice.parent ? (
                      <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                        None (top-level slice)
                      </div>
                    ) : (
                      <div>
                        <button
                          type="button"
                          className="aq-inline-link"
                          onClick={() => onOpenSlice(slice.parent!, 'overview')}
                        >
                          {getSliceDisplayTitle(parentSlice, slice.parent)} →
                        </button>
                        {parentSlice?.summary && (
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, lineHeight: 1.45 }}>
                            {parentSlice.summary}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Siblings (shown when slice has a parent) */}
                  {slice.parent && (
                    <div className="aq-family-col">
                      <div className="aq-family-label">Sibling Slices</div>
                      {siblingSlices.length === 0 ? (
                        <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                          No other children under {getSliceDisplayTitle(parentSlice, slice.parent)}
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {siblingSlices.map((sib) => (
                            <div key={sib.slice}>
                              <button
                                type="button"
                                className="aq-inline-link"
                                onClick={() => onOpenSlice(sib.slice, 'overview')}
                              >
                                {getSliceDisplayTitle(sib)} →
                              </button>
                              {sib.summary && (
                                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, lineHeight: 1.45 }}>
                                  {sib.summary}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Children */}
                  {childSlices.length > 0 && (
                    <div className="aq-family-col">
                      <div className="aq-family-label">Child Slices</div>
                      <div style={{ display: 'grid', gap: 10 }}>
                        {childSlices.map(({ name, slice: ch }) => (
                          <div key={name}>
                            <button
                              type="button"
                              className="aq-inline-link"
                              onClick={() => onOpenSlice(name, 'overview')}
                            >
                              {getSliceDisplayTitle(ch, name)} →
                            </button>
                            {ch?.summary && (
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
              )}
            </section>

            {/* 3. Enabled Purposes */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Enabled Purposes</h2>
              <p className="aq-doc-sub">
                Product purposes fulfilled by this slice&apos;s capabilities
              </p>

              {slicePurposes.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  No product purposes directly linked to this slice.
                </div>
              ) : (
                <div className="aq-doc-list">
                  {slicePurposes.map(({ id, purpose, useCases }) => (
                    <button
                      key={id}
                      type="button"
                      className="aq-doc-row"
                      onClick={() => onOpenPurpose(id)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="aq-doc-row-title">
                          {purpose ? purpose.title : formatEntityTitle(id)}
                        </div>
                        {purpose?.summary && (
                          <div className="aq-doc-row-desc">{purpose.summary}</div>
                        )}
                        {useCases.length > 0 && (
                          <div
                            style={{
                              fontSize: 12,
                              color: 'var(--muted)',
                              marginTop: 5,
                            }}
                          >
                            Use Cases: {useCases.map((u) => u.title).join(', ')}
                          </div>
                        )}
                      </div>
                      <span className="aq-doc-row-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Additional Context: Connections, Libraries & Persistence */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Connections &amp; Footprint</h2>
              <p className="aq-doc-sub">
                Cross-slice dependencies, shared utilities, and owned persistence
              </p>

              <div className="aq-meta-grid">
                {/* Incoming */}
                <div>
                  <div className="aq-family-label">Used By (Incoming)</div>
                  {incomingConnections.length === 0 && !isMountedInHostGlue ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>None</div>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5, fontSize: 13 }}>
                      {isMountedInHostGlue && (
                        <li>
                          <span>Host Application Shell</span>{' '}
                          <span style={{ color: 'var(--muted)', fontSize: 12 }}>(mounted route)</span>
                        </li>
                      )}
                      {incomingConnections.map((conn) => (
                        <li key={conn.sliceName}>
                          <button
                            type="button"
                            className="aq-inline-link"
                            onClick={() => onOpenSlice(conn.sliceName, 'overview')}
                          >
                            {getSliceDisplayTitle(conn.caller, conn.sliceName)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Outgoing */}
                <div>
                  <div className="aq-family-label">Calls (Outgoing)</div>
                  {outgoingConnections.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>None (self-contained)</div>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5, fontSize: 13 }}>
                      {outgoingConnections.map((conn) => (
                        <li key={conn.sliceName}>
                          <button
                            type="button"
                            className="aq-inline-link"
                            onClick={() => onOpenSlice(conn.sliceName, 'overview')}
                          >
                            {getSliceDisplayTitle(conn.target, conn.sliceName)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Shared Libraries */}
                <div>
                  <div className="aq-family-label">Shared Libraries</div>
                  {slice.libraries.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>None</div>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5, fontSize: 13 }}>
                      {slice.libraries.map((libName) => {
                        const lib = libByName.get(libName);
                        return (
                          <li key={libName} title={lib?.summary || libName}>
                            <span>{formatEntityTitle(libName)}</span>
                            {lib?.scope && (
                              <span style={{ color: 'var(--muted)', fontSize: 12 }}> · {lib.scope}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Database Tables & Routes */}
                <div>
                  <div className="aq-family-label">Database Tables</div>
                  {slice.dbTables.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>Stateless (no tables)</div>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5, fontSize: 13 }}>
                      {slice.dbTables.map((tbl) => (
                        <li key={tbl.name}>
                          <button
                            type="button"
                            className="aq-inline-link mono"
                            style={{ fontSize: 12.5 }}
                            onClick={() => onChangeSubView('internals')}
                            title="Inspect columns in Internals"
                          >
                            {tbl.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {slice.routes.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <div className="aq-family-label">Routes</div>
                      <div className="mono" style={{ fontSize: 12.5, color: 'var(--fg)' }}>
                        {slice.routes.join(', ')}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {/* ===================================================================
            INTERNALS: Technical Schema, NFRs, YAML Contract & Symbols
           =================================================================== */}
        {subView === 'internals' && (
          <>
            {/* Database Schema & Columns */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Database Schema</h2>
              <p className="aq-doc-sub">
                {slice.db_prefix
                  ? `Isolated persistence namespace with mandatory prefix "${slice.db_prefix}"`
                  : 'Stateless slice (db_prefix: null)'}
              </p>

              {slice.dbTables.length === 0 ? (
                slice.database ? (
                  <MarkdownBlock content={slice.database} />
                ) : (
                  <div style={{ color: 'var(--muted)', fontSize: 13 }}>
                    Stateless slice (<code>db_prefix: null</code>) — owns zero database tables.
                  </div>
                )
              ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                  {slice.dbTables.map((tbl) => (
                    <div key={tbl.name} className="aq-card" style={{ padding: 0, overflow: 'hidden' }}>
                      <div
                        style={{
                          padding: '9px 14px',
                          background: 'var(--bg-subtle)',
                          borderBottom: '1px solid var(--border)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <span className="mono" style={{ fontWeight: 700, fontSize: 13, color: 'var(--success)' }}>
                          {tbl.name}
                        </span>
                        {!tbl.prefixMatch && (
                          <span className="mono" style={{ color: 'var(--warning)', fontSize: 11 }}>
                            Prefix mismatch
                          </span>
                        )}
                      </div>

                      <div style={{ overflowX: 'auto' }}>
                        <table className="aq-table">
                          <thead>
                            <tr>
                              <th style={{ width: '30%' }}>Column</th>
                              <th style={{ width: '24%' }}>Type</th>
                              <th>Description / Constraints</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tbl.columns.map((col) => (
                              <tr key={col.name}>
                                <td className="mono" style={{ fontWeight: 600 }}>
                                  {col.name}
                                </td>
                                <td className="mono" style={{ color: 'var(--code-fg)' }}>
                                  {col.type || '—'}
                                </td>
                                <td style={{ color: 'var(--muted)' }}>{col.description || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Non-Functional Requirements */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Non-Functional Requirements</h2>
              <p className="aq-doc-sub">
                SLAs, idempotency, security, observability, and operational invariants
              </p>
              <MarkdownBlock
                content={slice.nfr}
                emptyLabel="No non-functional requirements specified."
              />
            </section>

            {/* YAML Contract & Governance Policy */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Contract &amp; Governance Policy</h2>
              <p className="aq-doc-sub">
                Frontmatter contract fields and public barrel exports
              </p>

              <div style={{ overflowX: 'auto' }}>
                <table className="aq-table">
                  <tbody>
                    <tr>
                      <td className="mono" style={{ width: 140, color: 'var(--primary)', fontWeight: 600 }}>
                        slice
                      </td>
                      <td className="mono">{slice.slice}</td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        file
                      </td>
                      <td className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                        {slice.filePath}
                      </td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        db_prefix
                      </td>
                      <td className="mono">{slice.db_prefix ?? 'null (stateless)'}</td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        policy
                      </td>
                      <td>
                        <span className="mono" style={{ fontWeight: 600 }}>
                          {slice.policy.preset}
                        </span>
                        {slice.policy.instructions.length > 0 && (
                          <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12, color: 'var(--muted)' }}>
                            {slice.policy.instructions.map((inst, idx) => (
                              <li key={idx}>{inst}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        exports
                      </td>
                      <td className="mono">
                        {slice.exports.length === 0 ? (
                          <span style={{ color: 'var(--muted)' }}>[]</span>
                        ) : (
                          slice.exports.join(', ')
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Symbol-Level Call Boundaries */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Symbol-Level Call Boundaries</h2>
              <p className="aq-doc-sub">
                Imported and consumed public barrel symbols across slice boundaries
              </p>

              <div className="aq-meta-grid">
                <div>
                  <div className="aq-family-label">Outbound Imports</div>
                  {outgoingConnections.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>None</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {outgoingConnections.map((c) => (
                        <div key={c.sliceName}>
                          <button
                            type="button"
                            className="aq-inline-link mono"
                            style={{ fontSize: 12.5 }}
                            onClick={() => onOpenSlice(c.sliceName, 'internals')}
                          >
                            {c.sliceName} →
                          </button>
                          {c.symbols.length > 0 && (
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--code-fg)', marginTop: 2 }}>
                              {c.symbols.join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="aq-family-label">Inbound Consumers</div>
                  {incomingConnections.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>None</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {incomingConnections.map((c) => (
                        <div key={c.sliceName}>
                          <button
                            type="button"
                            className="aq-inline-link mono"
                            style={{ fontSize: 12.5 }}
                            onClick={() => onOpenSlice(c.sliceName, 'internals')}
                          >
                            {c.sliceName} →
                          </button>
                          {c.symbols.length > 0 && (
                            <div className="mono" style={{ fontSize: 11.5, color: 'var(--code-fg)', marginTop: 2 }}>
                              {c.symbols.join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
};
