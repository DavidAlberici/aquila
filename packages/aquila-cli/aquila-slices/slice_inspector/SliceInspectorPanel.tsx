// @aquila-slice slice_inspector

import React, { useEffect, useState } from 'react';
import type {
  CallReference,
  CapabilitySpec,
  Diagnostic,
  LibrarySpec,
  PolicyPreset,
  SliceNode,
} from '../../aquila-libraries/aquila_schema/index.js';
import { MarkdownProse } from './MarkdownProse.js';
import { TechSpecificationsView } from './TechSpecificationsView.js';

export interface SliceInspectorPanelProps {
  slice: SliceNode;
  allSlices: SliceNode[];
  libraries: LibrarySpec[];
  diagnostics: Diagnostic[];
  initialTab?: 'internals' | 'tech-specs';
  onClose: () => void;
  onSelectSlice?: (sliceName: string) => void;
  onOpenSliceWork?: (sliceName: string) => void;
}

const POLICY_BADGE_CLASSES: Record<PolicyPreset, string> = {
  'fully-automated': 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  'migration-gated': 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  'plan-gated': 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  locked: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

const RELATION_BADGE_CLASSES: Record<string, string> = {
  parent: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
  child: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  sibling: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  cousin: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  self: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  missing: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
};

function resolveOutboundRelation(
  call: CallReference,
  slice: SliceNode,
  allSlices: SliceNode[],
): NonNullable<CallReference['relation']> {
  if (call.relation) return call.relation;
  if (call.slice === slice.slice) return 'self';
  if (call.slice === slice.parent) return 'parent';
  if (slice.children.includes(call.slice)) return 'child';
  const target = allSlices.find((s) => s.slice === call.slice);
  if (!target) return 'missing';
  if (target.parent === slice.parent) return 'sibling';
  return 'cousin';
}

function CapabilityCard({ cap }: { cap: CapabilitySpec }): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900/60">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-slate-800/50"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-100">{cap.title || cap.capability}</span>
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
              {cap.capability}
            </code>
            {cap.isPlanOnly ? (
              <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                PLAN
              </span>
            ) : null}
          </div>
          {cap.summary ? <p className="text-xs leading-relaxed text-slate-300">{cap.summary}</p> : null}

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
            {cap.intentions.map((intent) => (
              <span
                key={intent}
                className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-indigo-300"
              >
                {intent}
              </span>
            ))}
            {cap.exports.map((exp) => (
              <code
                key={exp}
                className="rounded border border-slate-700 bg-slate-950/70 px-1.5 py-0.5 font-mono text-sky-300"
              >
                {exp}
              </code>
            ))}
            {cap.calls.map((c) => (
              <span
                key={c.slice}
                className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-slate-300"
              >
                -&gt; {c.slice}
              </span>
            ))}
          </div>
        </div>
        <span className="mt-0.5 shrink-0 font-mono text-xs text-slate-400" aria-hidden="true">
          {expanded ? '−' : '+'}
        </span>
      </button>

      {expanded ? (
        <div className="space-y-4 border-t border-slate-800 bg-slate-950/50 px-3.5 py-3">
          {cap.flowMarkdown.trim() ? (
            <div className="space-y-1">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Flow &amp; Payloads
              </h4>
              <MarkdownProse content={cap.flowMarkdown} />
            </div>
          ) : null}
          {cap.rulesMarkdown.trim() ? (
            <div className="space-y-1">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Rules &amp; Edge Cases
              </h4>
              <MarkdownProse content={cap.rulesMarkdown} />
            </div>
          ) : null}
          {cap.interfaceMarkdown.trim() ? (
            <div className="space-y-1">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Interface &amp; Host Glue
              </h4>
              <MarkdownProse content={cap.interfaceMarkdown} />
            </div>
          ) : null}
          {!cap.flowMarkdown.trim() && !cap.rulesMarkdown.trim() && !cap.interfaceMarkdown.trim() ? (
            <p className="text-xs italic text-slate-500">No detailed capability markdown sections.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SliceInspectorPanel({
  slice,
  allSlices,
  libraries,
  diagnostics,
  initialTab = 'internals',
  onClose,
  onSelectSlice,
  onOpenSliceWork,
}: SliceInspectorPanelProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<'internals' | 'tech-specs'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, slice.slice]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const policyBadgeClass =
    POLICY_BADGE_CLASSES[slice.policy.preset] ?? 'border-slate-700 bg-slate-800 text-slate-300';

  const hasAnyCalls = slice.calls.length > 0 || slice.inboundCalls.length > 0;

  return (
    <aside
      aria-label={`Slice inspector: ${slice.slice}`}
      className="flex h-full w-full flex-col border-l border-slate-800 bg-slate-950 text-slate-100 shadow-2xl"
    >
      {/* Header */}
      <header className="space-y-3 border-b border-slate-800 bg-slate-900/90 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-mono text-lg font-bold text-slate-50">{slice.slice}</h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${policyBadgeClass}`}
              >
                {slice.policy.preset}
              </span>
              {slice.isPlanOnly ? (
                <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                  PLAN
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {slice.parent !== null ? (
                <button
                  type="button"
                  onClick={() => onSelectSlice?.(slice.parent as string)}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300"
                >
                  <span className="text-slate-400">Parent:</span>
                  <span className="font-mono">{slice.parent}</span>
                </button>
              ) : (
                <span className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400">
                  Root slice
                </span>
              )}

              {slice.workStatus.hasUpcoming ? (
                <button
                  type="button"
                  onClick={() => onOpenSliceWork?.(slice.slice)}
                  aria-label="Open upcoming work"
                  className="inline-flex items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25"
                >
                  <span aria-hidden="true">🌱</span>
                  <span>
                    Upcoming work
                    {slice.workStatus.totalActiveCount > 0
                      ? ` (${slice.workStatus.totalActiveCount})`
                      : ''}
                  </span>
                </button>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="shrink-0 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:bg-slate-700 hover:text-white"
          >
            Close
          </button>
        </div>

        {slice.policy.instructions.length > 0 ? (
          <ul className="space-y-1 rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
            {slice.policy.instructions.map((instr, idx) => (
              <li key={idx} className="leading-relaxed">
                <span className="mr-1.5 text-slate-500">•</span>
                {instr}
              </li>
            ))}
          </ul>
        ) : null}

        {/* Top Tabs */}
        <div role="tablist" aria-label="Slice inspector views" className="flex gap-1 pt-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'internals'}
            onClick={() => setActiveTab('internals')}
            className={
              activeTab === 'internals'
                ? 'rounded-md border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200'
                : 'rounded-md border border-transparent px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
            }
          >
            Slice Internals
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tech-specs'}
            onClick={() => setActiveTab('tech-specs')}
            className={
              activeTab === 'tech-specs'
                ? 'rounded-md border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200'
                : 'rounded-md border border-transparent px-3 py-1.5 text-xs font-medium text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
            }
          >
            Tech Specifications
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {activeTab === 'tech-specs' ? (
          <TechSpecificationsView slice={slice} libraries={libraries} diagnostics={diagnostics} />
        ) : (
          <div className="space-y-6" data-testid="slice-internals-view">
            {/* Domain & Summary */}
            <section aria-labelledby="internals-domain-heading" className="space-y-2">
              <h3
                id="internals-domain-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Domain &amp; Summary
              </h3>
              <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/50 p-3.5">
                {slice.summary ? (
                  <p className="text-xs font-medium leading-relaxed text-slate-100">{slice.summary}</p>
                ) : null}
                {slice.domainMarkdown.trim() ? (
                  <MarkdownProse content={slice.domainMarkdown} />
                ) : !slice.summary ? (
                  <p className="text-xs italic text-slate-500">No domain description provided.</p>
                ) : null}
              </div>
            </section>

            {/* Capabilities */}
            <section aria-labelledby="internals-capabilities-heading" className="space-y-2.5">
              <h3
                id="internals-capabilities-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Capabilities ({slice.capabilities.length})
              </h3>
              {slice.capabilities.length === 0 ? (
                <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
                  No capabilities declared.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {slice.capabilities.map((cap) => (
                    <CapabilityCard key={`${slice.slice}:${cap.capability}`} cap={cap} />
                  ))}
                </div>
              )}
            </section>

            {/* Children Slices */}
            <section aria-labelledby="internals-children-heading" className="space-y-2.5">
              <h3
                id="internals-children-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Children Slices ({slice.children.length})
              </h3>
              {slice.children.length === 0 ? (
                <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
                  No child slices.
                </p>
              ) : (
                <div className="space-y-2">
                  {slice.children.map((childName) => {
                    const childNode = allSlices.find((s) => s.slice === childName);
                    return (
                      <button
                        key={childName}
                        type="button"
                        onClick={() => onSelectSlice?.(childName)}
                        className="flex w-full flex-col items-start gap-1 rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-left transition-colors hover:border-sky-500/40 hover:bg-slate-800/70"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-sky-300">
                            {childName}
                          </span>
                          <span className="text-[11px] text-slate-400">Inspect -&gt;</span>
                        </div>
                        {childNode?.summary ? (
                          <p className="text-xs leading-relaxed text-slate-400">{childNode.summary}</p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Family Connections */}
            <section aria-labelledby="internals-connections-heading" className="space-y-3">
              <h3
                id="internals-connections-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Family Connections
              </h3>
              {!hasAnyCalls ? (
                <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
                  No family connections (0 outbound, 0 inbound calls).
                </p>
              ) : (
                <div className="space-y-4">
                  {/* Outbound Calls */}
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Outbound Calls ({slice.calls.length})
                    </h4>
                    {slice.calls.length === 0 ? (
                      <p className="text-xs italic text-slate-500">No outbound calls.</p>
                    ) : (
                      <ul className="space-y-2">
                        {slice.calls.map((call) => {
                          const relation = resolveOutboundRelation(call, slice, allSlices);
                          const relClass =
                            RELATION_BADGE_CLASSES[relation] ??
                            'border-slate-700 bg-slate-800 text-slate-300';
                          return (
                            <li
                              key={`out-${call.slice}`}
                              className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectSlice?.(call.slice)}
                                  className="font-mono font-semibold text-sky-300 hover:underline"
                                >
                                  {call.slice}
                                </button>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${relClass}`}
                                >
                                  {relation}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] text-slate-400">Symbols:</span>
                                {call.symbols.length > 0 ? (
                                  call.symbols.map((sym) => (
                                    <code
                                      key={sym}
                                      className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
                                    >
                                      {sym}
                                    </code>
                                  ))
                                ) : (
                                  <span className="text-[11px] italic text-slate-500">
                                    No symbols listed
                                  </span>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Inbound Calls */}
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Inbound Calls ({slice.inboundCalls.length})
                    </h4>
                    {slice.inboundCalls.length === 0 ? (
                      <p className="text-xs italic text-slate-500">No inbound calls.</p>
                    ) : (
                      <ul className="space-y-2">
                        {slice.inboundCalls.map((inCall) => {
                          const relClass =
                            RELATION_BADGE_CLASSES[inCall.relation] ??
                            'border-slate-700 bg-slate-800 text-slate-300';
                          return (
                            <li
                              key={`in-${inCall.slice}`}
                              className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectSlice?.(inCall.slice)}
                                  className="font-mono font-semibold text-sky-300 hover:underline"
                                >
                                  {inCall.slice}
                                </button>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${relClass}`}
                                >
                                  {inCall.relation}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] text-slate-400">Symbols:</span>
                                {inCall.symbols.length > 0 ? (
                                  inCall.symbols.map((sym) => (
                                    <code
                                      key={sym}
                                      className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
                                    >
                                      {sym}
                                    </code>
                                  ))
                                ) : (
                                  <span className="text-[11px] italic text-slate-500">
                                    No symbols listed
                                  </span>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}
