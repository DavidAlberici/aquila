import React, { useMemo } from 'react';
import type { AquilaModel, AquilaPurpose, AquilaUseCase } from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle } from '../utils/format';
import type { DetailSubView } from '../utils/navigation';
import { BreadcrumbBar } from './BreadcrumbBar';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  sliceName: string;
  capabilitySlug: string;
  subView: DetailSubView;
  onChangeSubView: (subView: DetailSubView) => void;
  onOpenSlice: (sliceName: string, subView?: DetailSubView) => void;
  onOpenPurpose: (purposeId: string, useCaseId?: string | null) => void;
  onNavigateCto: (nodeId?: string | null) => void;
}

const STANDARD_FM_KEYS = new Set([
  'capability',
  'title',
  'slice',
  'summary',
  'purposes',
  'use_cases',
  'intentions',
  'exports',
  'calls',
]);

export const CapabilityDetailView: React.FC<Props> = ({
  model,
  sliceName,
  capabilitySlug,
  subView,
  onChangeSubView,
  onOpenSlice,
  onOpenPurpose,
  onNavigateCto,
}) => {
  const sliceByName = useMemo(
    () => new Map(model.slices.map((s) => [s.slice, s])),
    [model.slices],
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

  const owningSlice = sliceByName.get(sliceName) ?? null;
  const capability = useMemo(
    () => owningSlice?.capabilities.find((c) => c.capability === capabilitySlug) ?? null,
    [owningSlice, capabilitySlug],
  );

  const extraFrontmatterEntries = useMemo(() => {
    if (!capability?.frontmatter) return [];
    return Object.entries(capability.frontmatter).filter(([k]) => !STANDARD_FM_KEYS.has(k));
  }, [capability]);

  if (!owningSlice || !capability) {
    return (
      <div className="aq-doc-wrap">
        <BreadcrumbBar
          items={[
            { label: 'CTO', onClick: () => onNavigateCto(null) },
            {
              prefix: 'Slice:',
              label: getSliceDisplayTitle(owningSlice, sliceName),
              onClick: () => onOpenSlice(sliceName, 'overview'),
            },
            { prefix: 'Capability:', label: formatEntityTitle(capabilitySlug) },
          ]}
        />
        <article className="aq-doc">
          <div style={{ fontWeight: 700, color: 'var(--error)', marginBottom: 6 }}>
            Capability not found
          </div>
          <div style={{ color: 'var(--muted)' }}>
            Could not locate capability <code>{`${sliceName}/${capabilitySlug}`}</code> in scanned repository contracts.
          </div>
        </article>
      </div>
    );
  }

  const owningSliceTitle = getSliceDisplayTitle(owningSlice, sliceName);
  const capUseCases = capability.useCases ?? [];

  const fullMarkdownBody =
    capability.body && capability.body.trim()
      ? capability.body
      : [
          capability.flowAndPayloads ? `## Flow & Payloads\n${capability.flowAndPayloads}` : '',
          capability.rulesAndEdgeCases ? `## Rules & Edge Cases\n${capability.rulesAndEdgeCases}` : '',
          capability.interfaceAndHostGlue
            ? `## Interface & Host Glue\n${capability.interfaceAndHostGlue}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');

  return (
    <div className="aq-doc-wrap">
      <BreadcrumbBar
        items={[
          { label: 'CTO', onClick: () => onNavigateCto(owningSlice.slice) },
          {
            prefix: 'Slice:',
            label: owningSliceTitle,
            onClick: () => onOpenSlice(owningSlice.slice, 'overview'),
          },
          { prefix: 'Capability:', label: capability.title },
        ]}
        rightSlot={
          <div className="aq-segmented" role="tablist" aria-label="Capability View Mode">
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
        <header className="aq-doc-header">
          <div className="aq-doc-eyebrow">
            <span>Capability</span>
            <span style={{ color: 'var(--muted)', opacity: 0.6 }}>·</span>
            <span className="aq-doc-eyebrow-slug mono">{capability.capability}</span>
            {capability.isPlanOnly && (
              <span className="aq-pill mono" style={{ color: 'var(--warning)', fontSize: 10.5 }}>
                Planned (-plan.md)
              </span>
            )}
          </div>
          <h1 className="aq-doc-title">{capability.title}</h1>
          <p className="aq-doc-lead">{capability.summary || 'No summary specified.'}</p>
        </header>

        {subView === 'overview' && (
          <>
            {/* 1. Flow & Behavior */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Flow &amp; Payloads</h2>
              <p className="aq-doc-sub">Functional execution steps and data payloads</p>
              <MarkdownBlock
                content={capability.flowAndPayloads}
                emptyLabel="No flow steps documented yet."
              />
            </section>

            {/* 2. Business Rules & Edge Cases */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Rules &amp; Edge Cases</h2>
              <p className="aq-doc-sub">Invariants, validations, and failure handling</p>
              <MarkdownBlock
                content={capability.rulesAndEdgeCases}
                emptyLabel="No special rules or edge cases documented."
              />
            </section>

            {/* 3. Enabled Use Cases & Purposes */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">
                {capUseCases.length > 0 ? 'Enabled Use Cases & Purposes' : 'Enabled Purposes'}
              </h2>
              <p className="aq-doc-sub">
                {capUseCases.length > 0
                  ? 'User journeys and product purposes fulfilled by this capability'
                  : 'Product purposes fulfilled by this capability'}
              </p>

              {capUseCases.length === 0 && capability.purposes.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                  No product purposes or use cases linked.
                </div>
              ) : (
                <div className="aq-doc-list">
                  {capUseCases.map((ucId) => {
                    const uc = useCaseById.get(ucId);
                    const ownerPurpose = uc ? purposeById.get(uc.purposeId) : undefined;
                    return (
                      <button
                        key={`uc:${ucId}`}
                        type="button"
                        className="aq-doc-row"
                        onClick={() => {
                          if (uc) onOpenPurpose(uc.purposeId, uc.id);
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            className="aq-doc-row-title"
                            style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                          >
                            <span>{uc ? uc.title : formatEntityTitle(ucId)}</span>
                            <span
                              className="aq-pill mono"
                              style={{ fontSize: 10.5, color: 'var(--primary)' }}
                            >
                              Use Case
                            </span>
                            {uc?.actor && (
                              <span
                                className="aq-pill"
                                style={{ fontSize: 10.5, color: 'var(--muted)' }}
                              >
                                {formatEntityTitle(uc.actor)}
                              </span>
                            )}
                          </div>
                          {uc?.summary && <div className="aq-doc-row-desc">{uc.summary}</div>}
                          {ownerPurpose && (
                            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                              Purpose: {ownerPurpose.title}
                            </div>
                          )}
                        </div>
                        <span className="aq-doc-row-arrow" aria-hidden="true">
                          →
                        </span>
                      </button>
                    );
                  })}

                  {capability.purposes.map((pid) => {
                    const p = purposeById.get(pid);
                    return (
                      <button
                        key={`p:${pid}`}
                        type="button"
                        className="aq-doc-row"
                        onClick={() => onOpenPurpose(pid)}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div className="aq-doc-row-title">
                            {p ? p.title : formatEntityTitle(pid)}
                          </div>
                          {p?.summary && <div className="aq-doc-row-desc">{p.summary}</div>}
                        </div>
                        <span className="aq-doc-row-arrow" aria-hidden="true">
                          →
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 4. Slice Ownership & Collaborations */}
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Slice &amp; Collaborations</h2>
              <p className="aq-doc-sub">Owning domain slice and cross-slice calls</p>

              <div className="aq-meta-grid">
                <div>
                  <div className="aq-family-label">Owning Slice</div>
                  <button
                    type="button"
                    className="aq-inline-link"
                    onClick={() => onOpenSlice(owningSlice.slice, 'overview')}
                  >
                    {owningSliceTitle} →
                  </button>
                  {owningSlice.summary && (
                    <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                      {owningSlice.summary}
                    </div>
                  )}
                </div>

                <div>
                  <div className="aq-family-label">Collaborating Slices Called</div>
                  {capability.calls.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                      None (self-contained inside {owningSliceTitle})
                    </div>
                  ) : (
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5, fontSize: 13 }}>
                      {capability.calls.map((c) => {
                        const target = sliceByName.get(c.slice);
                        return (
                          <li key={c.slice}>
                            <button
                              type="button"
                              className="aq-inline-link"
                              onClick={() => onOpenSlice(c.slice, 'overview')}
                            >
                              {getSliceDisplayTitle(target, c.slice)}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {capability.routes.length > 0 && (
                  <div>
                    <div className="aq-family-label">Routes</div>
                    <div className="mono" style={{ fontSize: 12.5 }}>
                      {capability.routes.join(', ')}
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {subView === 'internals' && (
          <>
            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">Markdown Specification</h2>
              <p className="aq-doc-sub mono">{capability.filePath}</p>
              <MarkdownBlock content={fullMarkdownBody} />
            </section>

            <section className="aq-doc-section">
              <h2 className="aq-doc-h2">YAML Frontmatter Contract</h2>
              <p className="aq-doc-sub">
                Machine-parsed frontmatter fields declared at the top of this capability contract
              </p>

              <div style={{ overflowX: 'auto' }}>
                <table className="aq-table">
                  <tbody>
                    <tr>
                      <td className="mono" style={{ width: 140, color: 'var(--primary)', fontWeight: 600 }}>
                        capability
                      </td>
                      <td className="mono">{capability.capability}</td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        title
                      </td>
                      <td style={{ fontWeight: 600 }}>{capability.title}</td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        slice
                      </td>
                      <td>
                        <button
                          type="button"
                          className="aq-inline-link mono"
                          onClick={() => onOpenSlice(owningSlice.slice, 'internals')}
                        >
                          {capability.slice} →
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        summary
                      </td>
                      <td style={{ color: 'var(--muted)' }}>{capability.summary}</td>
                    </tr>
                    {capUseCases.length > 0 && (
                      <tr>
                        <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                          use_cases
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                            {capUseCases.map((ucId) => {
                              const uc = useCaseById.get(ucId);
                              return (
                                <button
                                  key={ucId}
                                  type="button"
                                  className="aq-inline-link"
                                  onClick={() => {
                                    if (uc) onOpenPurpose(uc.purposeId, uc.id);
                                  }}
                                >
                                  {uc ? uc.title : ucId}{' '}
                                  <span className="mono" style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>
                                    ({ucId})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                    {capability.purposes.length > 0 && (
                      <tr>
                        <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                          purposes
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                            {capability.purposes.map((pid) => {
                              const p = purposeById.get(pid);
                              return (
                                <button
                                  key={pid}
                                  type="button"
                                  className="aq-inline-link"
                                  onClick={() => onOpenPurpose(pid)}
                                >
                                  {p ? p.title : pid}{' '}
                                  <span className="mono" style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 400 }}>
                                    ({pid})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        exports
                      </td>
                      <td className="mono">
                        {capability.exports.length === 0 ? (
                          <span style={{ color: 'var(--muted)' }}>[] (internal-only)</span>
                        ) : (
                          capability.exports.join(', ')
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                        calls
                      </td>
                      <td>
                        {capability.calls.length === 0 ? (
                          <span className="mono" style={{ color: 'var(--muted)' }}>[]</span>
                        ) : (
                          <div style={{ display: 'grid', gap: 6 }}>
                            {capability.calls.map((c) => (
                              <div key={c.slice}>
                                <button
                                  type="button"
                                  className="aq-inline-link mono"
                                  onClick={() => onOpenSlice(c.slice, 'internals')}
                                >
                                  {c.slice} →
                                </button>
                                {c.symbols.length > 0 && (
                                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--code-fg)', marginLeft: 8 }}>
                                    [{c.symbols.join(', ')}]
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                    {extraFrontmatterEntries.map(([key, val]) => (
                      <tr key={key}>
                        <td className="mono" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                          {key}
                        </td>
                        <td className="mono" style={{ fontSize: 11.5 }}>
                          {typeof val === 'string' ? val : JSON.stringify(val)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </article>
    </div>
  );
};
