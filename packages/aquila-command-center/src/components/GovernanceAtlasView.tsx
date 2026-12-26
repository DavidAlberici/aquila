import React from 'react';
import type { AquilaModel } from '../types/aquila';

interface Props {
  model: AquilaModel;
  onNavigateToSlice: (sliceName: string) => void;
  onLocateInTopology?: (sliceName: string) => void;
}

export const GovernanceAtlasView: React.FC<Props> = ({
  model,
  onNavigateToSlice,
  onLocateInTopology,
}) => {
  const statefulSlices = model.slices.filter((s) => s.db_prefix !== null);
  const statelessSlices = model.slices.filter((s) => s.db_prefix === null);

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {/* Governance Linter Panel */}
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
            <div style={{ fontSize: 15, fontWeight: 700 }}>
              Aquila v{model.meta.aquilaVersion} Architectural Governance Linter
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              Validates family call symmetry, unique 5-char database prefixes, symbol export parity, mandatory H2
              contract headings, global Purpose/Use Case IDs, and unified own_capabilities rules
            </div>
          </div>
          <span
            className="aq-pill mono"
            style={{
              color: model.meta.stats.errors === 0 ? 'var(--success)' : 'var(--error)',
              borderColor: model.meta.stats.errors === 0 ? 'var(--success)' : 'var(--error)',
            }}
          >
            {model.meta.stats.errors === 0 ? '✓ PASS · 0 ERRORS' : `✗ ${model.meta.stats.errors} ERRORS`}
          </span>
        </div>

        {model.diagnostics.length === 0 ? (
          <div className="aq-card" style={{ color: 'var(--success)', fontWeight: 600 }}>
            All {model.meta.stats.purposes} purposes, {model.meta.stats.useCases} use cases,{' '}
            {model.meta.stats.slices} vertical slices, {model.meta.stats.capabilities} capabilities, and{' '}
            {model.meta.stats.libraries} horizontal libraries satisfy every Aquila {model.meta.aquilaVersion} invariant.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 6 }}>
            {model.diagnostics.map((d, idx) => (
              <div key={idx} className="aq-card" style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                <span
                  className="aq-pill mono"
                  style={{ color: d.severity === 'error' ? 'var(--error)' : 'var(--warning)' }}
                >
                  {d.severity.toUpperCase()}
                </span>
                <span className="mono" style={{ fontWeight: 700 }}>
                  {d.code}
                </span>
                <span className="mono" style={{ color: 'var(--primary)' }}>
                  {d.entity}
                </span>
                <span style={{ color: 'var(--muted)' }}>{d.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PostgreSQL Isolated Ownership Atlas */}
      <div className="aq-panel" style={{ padding: 16 }}>
        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>
            Isolated Persistence Ownership Atlas ({model.meta.stats.dbTables} Tables across {statefulSlices.length}{' '}
            Namespaces)
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>
            Zero cross-slice foreign keys or shared tables — each slice owns an exclusive 5-character table prefix
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 10,
          }}
        >
          {statefulSlices.map((s) => (
            <div key={s.slice} className="aq-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <button
                    type="button"
                    className="aq-pill aq-pill-btn mono"
                    onClick={() => onNavigateToSlice(s.slice)}
                    style={{ fontWeight: 700 }}
                    title="Open Slice Internals & Schema"
                  >
                    {s.slice} →
                  </button>
                  {onLocateInTopology && (
                    <button
                      type="button"
                      className="aq-pill aq-pill-btn mono"
                      onClick={() => onLocateInTopology(s.slice)}
                      style={{ fontSize: 10.5, color: 'var(--muted)' }}
                      title="Locate on CTO Topology Map"
                    >
                      Map
                    </button>
                  )}
                </div>
                <span className="aq-pill mono" style={{ color: 'var(--success)' }}>
                  {s.db_prefix}
                </span>
              </div>
              <div style={{ display: 'grid', gap: 5 }}>
                {s.dbTables.map((t) => (
                  <div
                    key={t.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      padding: '4px 7px',
                      borderRadius: 5,
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <span className="mono">{t.name}</span>
                    <span className="mono" style={{ color: 'var(--muted)' }}>
                      {t.columns.length} cols
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {statelessSlices.length > 0 && (
          <div style={{ marginTop: 12, fontSize: 12.5, color: 'var(--muted)' }}>
            <strong>Stateless Orchestrator Slices (<code>db_prefix: null</code>):</strong>{' '}
            {statelessSlices.map((s) => (
              <button
                key={s.slice}
                type="button"
                className="aq-pill aq-pill-btn mono"
                style={{ marginLeft: 6 }}
                onClick={() => onNavigateToSlice(s.slice)}
              >
                {s.slice} →
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
