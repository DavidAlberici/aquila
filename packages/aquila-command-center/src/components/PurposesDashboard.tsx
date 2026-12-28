import React, { useMemo, useState } from 'react';
import type { AquilaModel, AquilaPurpose } from '../types/aquila';
import { formatEntityTitle } from '../utils/format';
import { MarkdownBlock } from './MarkdownBlock';

interface Props {
  model: AquilaModel;
  onOpenPurpose: (purposeId: string, useCaseId?: string | null) => void;
}

export const PurposesDashboard: React.FC<Props> = ({ model, onOpenPurpose }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedActor, setSelectedActor] = useState<string>('');
  const [selectedPersona, setSelectedPersona] = useState<string>('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const personas = model.personas ?? [];
  const personaByslug = useMemo(() => new Map(personas.map((p) => [p.persona, p])), [personas]);

  /** Purpose id -> persona slugs covering any of its (own or descendant) use cases. */
  const purposePersonas = useMemo(() => {
    const byId = new Map(model.purposes.map((p) => [p.id, p]));
    const cache = new Map<string, string[]>();
    const collect = (id: string, seen: Set<string>): string[] => {
      if (cache.has(id)) return cache.get(id)!;
      if (seen.has(id)) return [];
      seen.add(id);
      const p = byId.get(id);
      const set = new Set<string>();
      for (const uc of p?.useCases ?? []) for (const s of uc.personas ?? []) set.add(s);
      for (const ch of p?.children ?? []) for (const s of collect(ch, seen)) set.add(s);
      const out = Array.from(set).sort();
      cache.set(id, out);
      return out;
    };
    for (const p of model.purposes) collect(p.id, new Set());
    return cache;
  }, [model.purposes]);

  const hasNestedPurposes = useMemo(
    () => model.purposes.some((p) => p.children.length > 0),
    [model.purposes],
  );

  const actors = model.meta.actors ?? [];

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
    const hasFilter = Boolean(q || selectedActor || selectedPersona);

    if (hasFilter) {
      const directMatches = new Set<string>();
      for (const p of model.purposes) {
        const actorMatch = !selectedActor || (p.actors ?? []).includes(selectedActor);
        if (!actorMatch) continue;
        if (selectedPersona && !(p.useCases ?? []).some((uc) => (uc.personas ?? []).includes(selectedPersona))) continue;

        const purposeTextMatch =
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q);

        const useCaseTextMatch =
          !q ||
          (p.useCases ?? []).some(
            (uc) =>
              uc.title.toLowerCase().includes(q) ||
              uc.summary.toLowerCase().includes(q) ||
              uc.id.toLowerCase().includes(q) ||
              (uc.actor && uc.actor.toLowerCase().includes(q)) ||
              uc.acceptance.some((acc) => acc.toLowerCase().includes(q)),
          );

        if (purposeTextMatch || useCaseTextMatch) {
          directMatches.add(p.id);
          for (const anc of p.ancestors) directMatches.add(anc);
        }
      }
      return model.purposes.filter((p) => directMatches.has(p.id));
    }
    return model.purposes.filter((p) => !p.ancestors.some((anc) => collapsedIds.has(anc)));
  }, [model.purposes, collapsedIds, searchQuery, selectedActor, selectedPersona]);

  const isFiltering = Boolean(searchQuery.trim() || selectedActor || selectedPersona);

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
            <div className="aq-doc-eyebrow">Purposes &amp; Use Cases</div>
            <h1 className="aq-doc-title" style={{ marginBottom: 6 }}>
              Product Purposes
            </h1>
            <p className="aq-doc-lead" style={{ fontSize: 14, color: 'var(--muted)' }}>
              Explore high-level product outcomes, concrete user stories (use cases), and the capabilities that power them.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="aq-input"
              placeholder={
                model.meta.stats.useCases > 0
                  ? 'Filter purposes or use cases...'
                  : 'Filter purposes...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ minWidth: 230 }}
            />
            {hasNestedPurposes && !isFiltering && (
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

        {actors.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              padding: '0 0 14px',
              borderBottom: '1px solid var(--border)',
              marginBottom: 14,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginRight: 4 }}>
              Actor:
            </span>
            <button
              type="button"
              className={`aq-pill aq-pill-btn ${selectedActor === '' ? 'active' : ''}`}
              style={
                selectedActor === ''
                  ? { borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: 700 }
                  : undefined
              }
              onClick={() => setSelectedActor('')}
            >
              All Actors
            </button>
            {actors.map((actor) => {
              const active = selectedActor === actor;
              return (
                <button
                  key={actor}
                  type="button"
                  className="aq-pill aq-pill-btn"
                  style={
                    active
                      ? { borderColor: 'var(--primary)', color: 'var(--primary)', fontWeight: 700 }
                      : undefined
                  }
                  onClick={() => setSelectedActor(active ? '' : actor)}
                >
                  {formatEntityTitle(actor)}
                </button>
              );
            })}
          </div>
        )}

        {personas.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              padding: '0 0 14px',
              borderBottom: '1px solid var(--border)',
              marginBottom: 14,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginRight: 4 }}>
              Persona:
            </span>
            <button
              type="button"
              className="aq-pill aq-pill-btn"
              style={
                selectedPersona === ''
                  ? { borderColor: 'var(--accent-indigo)', color: 'var(--accent-indigo)', fontWeight: 700 }
                  : undefined
              }
              onClick={() => setSelectedPersona('')}
            >
              All Personas
            </button>
            {personas.map((pe) => {
              const active = selectedPersona === pe.persona;
              return (
                <button
                  key={pe.persona}
                  type="button"
                  className="aq-pill aq-pill-btn"
                  title={`${pe.summary}${pe.actor ? ` (actor: ${pe.actor})` : ''} — ${pe.resolvedUseCases.length} use case(s)`}
                  style={
                    active
                      ? { borderColor: 'var(--accent-indigo)', color: 'var(--accent-indigo)', fontWeight: 700 }
                      : undefined
                  }
                  onClick={() => setSelectedPersona(active ? '' : pe.persona)}
                >
                  👤 {pe.title}
                </button>
              );
            })}
          </div>
        )}

        <section className="aq-doc-section" style={{ paddingBottom: 0 }}>
          {visiblePurposes.length === 0 ? (
            <div style={{ color: 'var(--muted)', padding: '18px 0', fontSize: 13.5 }}>
              {model.purposes.length === 0
                ? 'No product purposes declared in this repository.'
                : 'No purposes or use cases match the active filter.'}
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {visiblePurposes.map((item) => {
                const hasChildren = item.children.length > 0;
                const isCollapsed = collapsedIds.has(item.id) && !isFiltering;
                const indentPx = hasNestedPurposes ? item.depth * 24 : 0;
                const ownUcCount = item.useCases?.length ?? 0;
                const rollupUcCount = item.totalUseCaseCount ?? ownUcCount;
                const directActors = Array.from(
                  new Set((item.useCases ?? []).map((u) => u.actor).filter(Boolean)),
                ) as string[];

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
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--fg)' }}>
                              {item.title}
                            </span>
                            {ownUcCount > 0 ? (
                              <span
                                className="aq-pill mono"
                                style={{ fontSize: 10.5, color: 'var(--primary)' }}
                              >
                                {ownUcCount} {ownUcCount === 1 ? 'use case' : 'use cases'}
                              </span>
                            ) : (
                              rollupUcCount > 0 && (
                                <span
                                  className="aq-pill mono"
                                  style={{ fontSize: 10.5, color: 'var(--muted)' }}
                                >
                                  {rollupUcCount} {rollupUcCount === 1 ? 'use case' : 'use cases'}
                                </span>
                              )
                            )}
                            {directActors.map((act) => (
                              <span
                                key={act}
                                className="aq-pill"
                                style={{ fontSize: 10.5, color: 'var(--muted)' }}
                              >
                                {formatEntityTitle(act)}
                              </span>
                            ))}
                            {(purposePersonas.get(item.id) ?? []).length > 0 && (
                              <span
                                className="aq-pill"
                                style={{ fontSize: 10.5, color: 'var(--accent-indigo)' }}
                                title={(purposePersonas.get(item.id) ?? [])
                                  .map((s) => personaByslug.get(s)?.title ?? s)
                                  .join(', ')}
                              >
                                👤 {(purposePersonas.get(item.id) ?? []).length}{' '}
                                {(purposePersonas.get(item.id) ?? []).length === 1 ? 'persona' : 'personas'}
                              </span>
                            )}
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
