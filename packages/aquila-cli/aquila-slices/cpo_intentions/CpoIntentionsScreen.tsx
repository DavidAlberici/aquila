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

interface ResolvedFeature {
  key: string;
  sliceName: string;
  title: string;
  summary: string;
  capabilitySlug: string;
}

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
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-slate-900">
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

function resolveFeatures(
  entry: IntentionEntry,
  capabilityLookup: Map<string, Map<string, CapabilitySpec>>,
): ResolvedFeature[] {
  const features: ResolvedFeature[] = [];

  for (const enabling of entry.enablingSlices) {
    const capMap = capabilityLookup.get(enabling.slice);
    for (const capSlug of enabling.capabilities) {
      const resolved = capMap?.get(capSlug);
      features.push({
        key: `${enabling.slice}:${capSlug}`,
        sliceName: enabling.slice,
        title: resolved?.title || capSlug,
        summary: resolved?.summary || '',
        capabilitySlug: resolved?.capability || capSlug,
      });
    }
  }

  return features;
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
      role="region"
      aria-label="Product Vision"
      className="rounded-xl border border-slate-200/80 bg-white px-5 py-3.5 text-sm leading-relaxed text-slate-600"
    >
      <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
        Vision
      </div>
      <div className="space-y-1.5">
        {lines.map((line, index) => {
          const isBullet = /^[-*]\s+/.test(line);
          const content = isBullet ? line.replace(/^[-*]\s+/, '') : line;
          return (
            <p
              key={index}
              className={
                isBullet ? 'pl-3 before:mr-2 before:text-slate-400 before:content-["•"]' : ''
              }
            >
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
  features: ResolvedFeature[];
  onOpenSliceInMap?: (sliceName: string) => void;
}

function IntentionCard({
  entry,
  features,
  onOpenSliceInMap,
}: IntentionCardProps): React.JSX.Element {
  return (
    <article
      data-testid={`intention-card-${entry.id}`}
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          {entry.title || entry.id}
        </h3>
        {entry.source === 'derived' ? (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
            Derived
          </span>
        ) : null}
      </div>

      {entry.summary ? (
        <p className="mt-1 text-sm leading-relaxed text-slate-600">{entry.summary}</p>
      ) : null}

      <div className="mt-4 border-t border-slate-100 pt-3">
        {features.length === 0 ? (
          <p className="text-xs text-slate-400">
            No enabling features mapped to this intention yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {features.map((feature) => (
              <li
                key={feature.key}
                className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-800">{feature.title}</div>
                  {feature.summary ? (
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {feature.summary}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSliceInMap?.(feature.sliceName)}
                  className="shrink-0 rounded-md px-2 py-1 font-mono text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  {feature.sliceName} ↗
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export function CpoIntentionsScreen({
  model,
  onOpenSliceInMap,
}: CpoIntentionsScreenProps): React.JSX.Element {
  const [searchQuery, setSearchQuery] = useState('');

  const capabilityLookup = useMemo(() => {
    const map = new Map<string, Map<string, CapabilitySpec>>();
    for (const slice of model.slices as SliceNode[]) {
      const capMap = new Map<string, CapabilitySpec>();
      for (const cap of slice.capabilities) {
        capMap.set(cap.capability, cap);
      }
      map.set(slice.slice, capMap);
    }
    return map;
  }, [model.slices]);

  const intentionsWithFeatures = useMemo(
    () =>
      model.intentions.map((entry) => ({
        entry,
        features: resolveFeatures(entry, capabilityLookup),
      })),
    [model.intentions, capabilityLookup],
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredIntentions = useMemo(() => {
    if (!trimmedQuery) {
      return intentionsWithFeatures;
    }

    return intentionsWithFeatures.filter(({ entry, features }) => {
      if (entry.title.toLowerCase().includes(trimmedQuery)) return true;
      if (entry.summary.toLowerCase().includes(trimmedQuery)) return true;
      if (entry.id.toLowerCase().includes(trimmedQuery)) return true;
      if (entry.enablingSlices.some((es) => es.slice.toLowerCase().includes(trimmedQuery))) {
        return true;
      }
      return features.some(
        (feature) =>
          feature.title.toLowerCase().includes(trimmedQuery) ||
          feature.summary.toLowerCase().includes(trimmedQuery) ||
          feature.capabilitySlug.toLowerCase().includes(trimmedQuery),
      );
    });
  }, [intentionsWithFeatures, trimmedQuery]);

  const visionMarkdown = model.meta.intentionsVisionMarkdown.trim();
  const totalCount = model.intentions.length;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8 text-slate-900">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Product Intentions
              </h1>
              {totalCount > 0 ? (
                <span className="text-xs text-slate-400">
                  {trimmedQuery
                    ? `${filteredIntentions.length} of ${totalCount}`
                    : `${totalCount} ${totalCount === 1 ? 'intention' : 'intentions'}`}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              High-level product outcomes and the features that deliver them.
            </p>
          </div>

          {totalCount > 0 ? (
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search intentions or features..."
              aria-label="Search intentions"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none sm:w-72"
            />
          ) : null}
        </header>

        {visionMarkdown ? <VisionBanner markdown={visionMarkdown} /> : null}

        {totalCount === 0 ? (
          <section
            role="region"
            aria-label="No intentions available"
            className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center"
          >
            <h2 className="text-base font-semibold text-slate-900">
              No product intentions defined yet
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500">
              Neither an{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                aquila-intentions.md
              </code>{' '}
              catalog nor any capabilities declaring{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                intentions
              </code>{' '}
              frontmatter were found in this repository.
            </p>
          </section>
        ) : filteredIntentions.length === 0 ? (
          <section
            role="region"
            aria-label="No matching intentions"
            className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center"
          >
            <p className="text-sm text-slate-600">
              No intentions match{' '}
              <span className="font-medium text-slate-900">
                &ldquo;{searchQuery.trim()}&rdquo;
              </span>
              .
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              Reset search
            </button>
          </section>
        ) : (
          <div className="space-y-4">
            {filteredIntentions.map(({ entry, features }) => (
              <IntentionCard
                key={entry.id}
                entry={entry}
                features={features}
                onOpenSliceInMap={onOpenSliceInMap}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
