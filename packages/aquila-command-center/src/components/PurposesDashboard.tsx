import React, { useMemo, useState } from 'react';
import type { AquilaModel, AquilaPurpose } from '../types/aquila';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  onOpenPurpose: (purposeId: string) => void;
}

export const PurposesDashboard: React.FC<Props> = ({ model, onOpenPurpose }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const hasNestedPurposes = useMemo(
    () => model.purposes.some((p) => p.children.length > 0),
    [model.purposes],
  );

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

  const visiblePurposes = useMemo<AquilaPurpose[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const directMatches = new Set<string>();
      for (const p of model.purposes) {
        if (p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)) {
          directMatches.add(p.id);
          for (const anc of p.ancestors) directMatches.add(anc);
        }
      }
      return model.purposes.filter((p) => directMatches.has(p.id));
    }
    return model.purposes.filter((p) => !p.ancestors.some((anc) => collapsedIds.has(anc)));
  }, [model.purposes, collapsedIds, searchQuery]);

  return (
    <div className="aq-doc-wrap">
      {model.meta.purposesVision && (
        <details className="aq-panel" style={{ padding: '12px 18px', boxShadow: 'none' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13.5 }}>
            Product Vision &amp; Notes
          </summary>
          <div style={{ marginTop: 10 }}>
            <MarkdownBlock content={model.meta.purposesVision} />
          </div>
        </details>
      )}

      <article className="aq-doc">
        <header
          className="aq-doc-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <div className="aq-doc-eyebrow">Purposes</div>
            <h1 className="aq-doc-title" style={{ marginBottom: 6 }}>
              Product Purposes
            </h1>
            <p className="aq-doc-lead" style={{ fontSize: 14, color: 'var(--muted)' }}>
              Select any product purpose to open its dedicated page with hierarchy, capabilities, and slices.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="aq-input"
              placeholder="Filter purposes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ minWidth: 220 }}
            />
            {hasNestedPurposes && !searchQuery.trim() && (
              <>
                <button type="button" className="aq-btn" onClick={expandAll}>
                  Expand All
                </button>
                <button type="button" className="aq-btn" onClick={collapseAll}>
                  Collapse All
                </button>
              </>
            )}
          </div>
        </header>

        <section className="aq-doc-section" style={{ paddingBottom: 0 }}>
          {visiblePurposes.length === 0 ? (
            <div style={{ color: 'var(--muted)', padding: '18px 0', fontSize: 13.5 }}>
              {model.purposes.length === 0
                ? 'No product purposes declared in this repository.'
                : `No purposes match "${searchQuery}".`}
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {visiblePurposes.map((item) => {
                const hasChildren = item.children.length > 0;
                const isCollapsed = collapsedIds.has(item.id) && !searchQuery.trim();
                const indentPx = hasNestedPurposes ? item.depth * 24 : 0;

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenPurpose(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenPurpose(item.id);
                      }
                    }}
                    className="aq-link-card"
                    style={{
                      marginLeft: indentPx,
                      width: indentPx > 0 ? `calc(100% - ${indentPx}px)` : '100%',
                      padding: '13px 16px',
                      background: item.depth === 0 ? 'var(--card)' : 'var(--bg-subtle)',
                      borderLeft:
                        hasNestedPurposes && item.depth > 0
                          ? '3px solid var(--card-border)'
                          : undefined,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, minWidth: 0 }}>
                        {hasChildren && (
                          <button
                            type="button"
                            onClick={(e) => toggleCollapsed(item.id, e)}
                            title={isCollapsed ? 'Expand sub-purposes' : 'Collapse sub-purposes'}
                            style={{
                              background: 'var(--panel)',
                              border: '1px solid var(--card-border)',
                              borderRadius: 5,
                              color: 'var(--fg)',
                              width: 22,
                              height: 22,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 11.5,
                              cursor: 'pointer',
                              padding: 0,
                              flexShrink: 0,
                              marginTop: 1,
                            }}
                          >
                            {isCollapsed ? '▸' : '▾'}
                          </button>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--fg)' }}>
                            {item.title}
                          </div>
                          {item.summary && (
                            <div
                              style={{
                                fontSize: 13,
                                color: 'var(--muted)',
                                marginTop: 4,
                                lineHeight: 1.5,
                              }}
                            >
                              {item.summary}
                            </div>
                          )}
                        </div>
                      </div>

                      <span
                        style={{
                          fontSize: 12.5,
                          color: 'var(--muted)',
                          flexShrink: 0,
                          paddingTop: 2,
                        }}
                        aria-hidden="true"
                      >
                        →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </article>
    </div>
  );
};

export const CpoPurposesDashboard = PurposesDashboard;
