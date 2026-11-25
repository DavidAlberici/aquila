// @aquila-slice cpo_intentions
// @aquila-capability browse_intentions

import React, { useMemo, useState } from 'react';
import type {
  AquilaModel,
  CapabilitySpec,
  IntentionEntry,
  SliceNode,
} from '../../aquila-libraries/aquila_schema/index.js';

export interface CpoIntentionsScreenProps {
  model: AquilaModel;
  onOpenSliceInMap?: (sliceName: string) => void;
}

const SOURCE_BADGE_CLASSES: Record<IntentionEntry['source'], string> = {
  catalog: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  derived: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
};

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em] text-sky-300"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-slate-100">
          {token.slice(2, -2)}
        </strong>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function VisionBanner({ markdown }: { markdown: string }): React.JSX.Element {
  const lines = markdown
    .trim()
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  return (
    <section
      aria-label="Product Vision"
      className="rounded-xl border border-indigo-500/30 bg-indigo-950/25 px-5 py-4"
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
          Product Vision
        </span>
      </div>
      <div className="space-y-1.5 text-sm leading-relaxed text-slate-200">
        {lines.map((line, index) => {
          const isBullet = /^[-*]\s+/.test(line);
          const content = isBullet ? line.replace(/^[-*]\s+/, '') : line;
          return (
            <p key={index} className={isBullet ? 'pl-3 before:mr-2 before:text-indigo-400 before:content-["•"]' : ''}>
              {renderInlineMarkdown(content)}
            </p>
          );
        })}
      </div>
    </section>
  );
}

interface IntentionCardProps {
  entry: IntentionEntry;
  sliceByName: Map<string, SliceNode>;
  expanded: boolean;
  onToggleExpand: () => void;
  onOpenSliceInMap?: (sliceName: string) => void;
}

function IntentionCard({
  entry,
  sliceByName,
  expanded,
  onToggleExpand,
  onOpenSliceInMap,
}: IntentionCardProps): React.JSX.Element {
  const sliceCount = entry.enablingSlices.length;
  const capabilityCount = entry.capabilityCount;

  return (
    <article
      data-testid={`intention-card-${entry.id}`}
      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 transition-colors hover:border-slate-700"
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-100">
                {entry.title || entry.id}
              </h3>
              <code className="rounded bg-slate-800/90 px-2 py-0.5 font-mono text-xs text-slate-300">
                {entry.id}
              </code>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${SOURCE_BADGE_CLASSES[entry.source]}`}
              >
                {entry.source}
              </span>
            </div>

            {entry.summary ? (
              <p className="text-sm leading-relaxed text-slate-300">{entry.summary}</p>
            ) : (
              <p className="text-xs italic text-slate-500">No summary provided.</p>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800"
          >
            <span>
              {sliceCount} {sliceCount === 1 ? 'slice' : 'slices'} · {capabilityCount}{' '}
              {capabilityCount === 1 ? 'capability' : 'capabilities'}
            </span>
            <span aria-hidden="true" className="text-[10px] text-slate-400">
              {expanded ? '▲' : '▼'}
            </span>
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="border-t border-slate-800 bg-slate-950/50 px-4 py-3.5 sm:px-5">
          {entry.enablingSlices.length === 0 ? (
            <p className="text-xs italic text-slate-400">
              No enabling slices or capabilities declare this intention yet.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Enabling Slices &amp; Capabilities
              </div>
              <div className="space-y-2.5">
                {entry.enablingSlices.map((enabling) => {
                  const sliceNode = sliceByName.get(enabling.slice);
                  const capMap = new Map<string, CapabilitySpec>();
                  if (sliceNode) {
                    for (const cap of sliceNode.capabilities) {
                      capMap.set(cap.capability, cap);
                    }
                  }

                  return (
                    <div
                      key={enabling.slice}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenSliceInMap?.(enabling.slice)}
                          className="group inline-flex items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-sky-300 transition-colors hover:border-sky-400/60 hover:bg-sky-500/20"
                        >
                          <span>{enabling.slice}</span>
                          <span className="font-sans text-[11px] font-normal text-sky-400/80 group-hover:text-sky-200">
                            → Map
                          </span>
                        </button>
                        {sliceNode?.summary ? (
                          <span className="min-w-0 flex-1 truncate text-xs text-slate-400">
                            {sliceNode.summary}
                          </span>
                        ) : null}
                      </div>

                      {enabling.capabilities.length > 0 ? (
                        <ul className="mt-2.5 space-y-1.5 border-l border-slate-800 pl-3">
                          {enabling.capabilities.map((capSlug) => {
                            const resolvedCap = capMap.get(capSlug);
                            const capTitle = resolvedCap?.title || capSlug;
                            const capSummary = resolvedCap?.summary || '';

                            return (
                              <li key={capSlug} className="space-y-0.5 text-xs">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-medium text-slate-200">{capTitle}</span>
                                  <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                                    {capSlug}
                                  </code>
                                </div>
                                {capSummary ? (
                                  <p className="leading-relaxed text-slate-400">{capSummary}</p>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}

export function CpoIntentionsScreen({
  model,
  onOpenSliceInMap,
}: CpoIntentionsScreenProps): React.JSX.Element {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const sliceByName = useMemo(() => {
    const map = new Map<string, SliceNode>();
    for (const slice of model.slices) {
      map.set(slice.slice, slice);
    }
    return map;
  }, [model.slices]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredIntentions = useMemo(() => {
    if (!trimmedQuery) {
      return model.intentions;
    }

    return model.intentions.filter((entry) => {
      if (entry.title.toLowerCase().includes(trimmedQuery)) return true;
      if (entry.id.toLowerCase().includes(trimmedQuery)) return true;
      if (entry.summary.toLowerCase().includes(trimmedQuery)) return true;
      return entry.enablingSlices.some((es) =>
        es.slice.toLowerCase().includes(trimmedQuery),
      );
    });
  }, [model.intentions, trimmedQuery]);

  const visionMarkdown = model.meta.intentionsVisionMarkdown.trim();
  const catalogCount = useMemo(
    () => model.intentions.filter((i) => i.source === 'catalog').length,
    [model.intentions],
  );
  const derivedCount = model.intentions.length - catalogCount;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 text-slate-100 sm:px-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">
            Product Intentions
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Black-box view of user outcomes and the slices &amp; capabilities that enable them.
          </p>
        </div>

        {model.intentions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1">
              {model.intentions.length}{' '}
              {model.intentions.length === 1 ? 'intention' : 'intentions'}
            </span>
            {catalogCount > 0 ? (
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
                {catalogCount} catalog
              </span>
            ) : null}
            {derivedCount > 0 ? (
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">
                {derivedCount} derived
              </span>
            ) : null}
          </div>
        ) : null}
      </header>

      {visionMarkdown ? <VisionBanner markdown={visionMarkdown} /> : null}

      {model.intentions.length === 0 ? (
        <section
          aria-label="No intentions available"
          className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-10 text-center"
        >
          <h2 className="text-base font-semibold text-slate-200">
            No product intentions defined yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-400">
            Neither an <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">aquila-intentions.md</code>{' '}
            catalog nor any capabilities declaring <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">intentions</code>{' '}
            frontmatter were found in this repository.
          </p>
        </section>
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search intentions by title, id, summary, or enabling slice..."
                aria-label="Search intentions"
                className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                Clear
              </button>
            ) : null}
          </div>

          {filteredIntentions.length === 0 ? (
            <section
              aria-label="No matching intentions"
              className="rounded-xl border border-slate-800 bg-slate-900/40 px-6 py-8 text-center"
            >
              <p className="text-sm text-slate-300">
                No intentions match <span className="font-semibold text-slate-100">&ldquo;{searchQuery.trim()}&rdquo;</span>.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
              >
                Reset search
              </button>
            </section>
          ) : (
            <div className="space-y-3">
              {filteredIntentions.map((entry) => (
                <IntentionCard
                  key={entry.id}
                  entry={entry}
                  sliceByName={sliceByName}
                  expanded={Boolean(expandedIds[entry.id])}
                  onToggleExpand={() => toggleExpand(entry.id)}
                  onOpenSliceInMap={onOpenSliceInMap}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
