// @aquila-slice slice_inspector

import React from 'react';
import type { Diagnostic, LibrarySpec, SliceNode } from '../../aquila-libraries/aquila_schema/index.js';
import { MarkdownProse } from './MarkdownProse.js';

export interface TechSpecificationsViewProps {
  slice: SliceNode;
  libraries: LibrarySpec[];
  diagnostics: Diagnostic[];
}

export function TechSpecificationsView({
  slice,
  libraries,
  diagnostics,
}: TechSpecificationsViewProps): React.JSX.Element {
  const slicePrefix = `slice:${slice.slice}`;
  const capabilityPrefix = `capability:${slice.slice}/`;
  const sliceDiagnostics = diagnostics.filter(
    (d) => d.entity === slicePrefix || d.entity.startsWith(capabilityPrefix),
  );

  const hasStructuredTables = slice.dbTables.length > 0;
  const trimmedDbMarkdown = slice.databaseMarkdown.trim();
  const hasRawDbProse = trimmedDbMarkdown.length > 0 && trimmedDbMarkdown.toLowerCase() !== 'none';

  const hasNfrItems = slice.nfrItems.length > 0;
  const trimmedNfrMarkdown = slice.nfrMarkdown.trim();
  const hasRawNfrProse = trimmedNfrMarkdown.length > 0 && trimmedNfrMarkdown.toLowerCase() !== 'none';

  return (
    <div className="space-y-6" data-testid="tech-specifications-view">
      {/* Database & Schema */}
      <section aria-labelledby="tech-db-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="tech-db-heading" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Database &amp; Prefix
          </h3>
          {slice.db_prefix !== null ? (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
              db_prefix: {slice.db_prefix}
            </span>
          ) : (
            <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 font-mono text-xs text-slate-300">
              Stateless (db_prefix: null)
            </span>
          )}
        </div>

        {hasStructuredTables ? (
          <div className="space-y-3">
            {slice.dbTables.map((table) => (
              <div
                key={table.name}
                className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3 py-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-100">{table.name}</span>
                    {table.description ? (
                      <p className="mt-0.5 text-xs text-slate-400">{table.description}</p>
                    ) : null}
                  </div>
                  <span
                    className={
                      table.prefixMatch
                        ? 'rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300'
                        : 'rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300'
                    }
                  >
                    {table.prefixMatch ? 'Prefix match' : 'Prefix mismatch'}
                  </span>
                </div>

                {table.columns.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-slate-950/60 text-slate-400">
                        <tr>
                          <th className="border-b border-slate-800 px-3 py-1.5 font-medium">Column</th>
                          <th className="border-b border-slate-800 px-3 py-1.5 font-medium">Type</th>
                          <th className="border-b border-slate-800 px-3 py-1.5 font-medium">Constraints</th>
                          <th className="border-b border-slate-800 px-3 py-1.5 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 text-slate-300">
                        {table.columns.map((col) => (
                          <tr key={col.name}>
                            <td className="px-3 py-1.5 font-mono text-sky-300">{col.name}</td>
                            <td className="px-3 py-1.5 font-mono text-slate-300">{col.type || '—'}</td>
                            <td className="px-3 py-1.5 font-mono text-amber-300/90">
                              {col.constraints || '—'}
                            </td>
                            <td className="px-3 py-1.5 text-slate-400">{col.description || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="px-3 py-2 text-xs italic text-slate-500">No columns declared.</p>
                )}
              </div>
            ))}
          </div>
        ) : hasRawDbProse ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
            <MarkdownProse content={trimmedDbMarkdown} />
          </div>
        ) : (
          <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
            None
          </p>
        )}
      </section>

      {/* Non-Functional Requirements */}
      <section aria-labelledby="tech-nfr-heading" className="space-y-3">
        <h3 id="tech-nfr-heading" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Non-Functional Requirements
        </h3>
        {hasNfrItems ? (
          <ul className="space-y-2">
            {slice.nfrItems.map((item, idx) => (
              <li
                key={`${item.category}-${idx}`}
                className="rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-xs text-slate-300"
              >
                {item.category ? (
                  <span className="mr-1.5 font-semibold text-slate-100">{item.category}:</span>
                ) : null}
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        ) : hasRawNfrProse ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
            <MarkdownProse content={trimmedNfrMarkdown} />
          </div>
        ) : (
          <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
            None
          </p>
        )}
      </section>

      {/* Referenced Aquila Libraries */}
      <section aria-labelledby="tech-libraries-heading" className="space-y-3">
        <h3
          id="tech-libraries-heading"
          className="text-xs font-semibold uppercase tracking-wider text-slate-400"
        >
          Referenced Libraries ({slice.libraries.length})
        </h3>
        {slice.libraries.length === 0 ? (
          <p className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-xs text-slate-400">
            None
          </p>
        ) : (
          <div className="space-y-2.5">
            {slice.libraries.map((libName) => {
              const resolved = libraries.find((lib) => lib.library === libName);
              if (!resolved) {
                return (
                  <div
                    key={libName}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-amber-200">{libName}</span>
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] text-amber-300">
                        Unresolved
                      </span>
                    </div>
                    <p className="mt-1 text-slate-400">Library specification not found in model.</p>
                  </div>
                );
              }

              return (
                <div
                  key={resolved.library}
                  className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-sky-300">{resolved.library}</span>
                    <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                      {resolved.scope}
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-300">{resolved.summary}</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-400">Exports:</span>
                    {resolved.exports.length > 0 ? (
                      resolved.exports.map((sym) => (
                        <code
                          key={sym}
                          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
                        >
                          {sym}
                        </code>
                      ))
                    ) : (
                      <span className="text-[11px] italic text-slate-500">None</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Slice Diagnostics */}
      <section aria-labelledby="tech-diagnostics-heading" className="space-y-3">
        <h3
          id="tech-diagnostics-heading"
          className="text-xs font-semibold uppercase tracking-wider text-slate-400"
        >
          Slice Diagnostics ({sliceDiagnostics.length})
        </h3>
        {sliceDiagnostics.length === 0 ? (
          <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-300">
            No diagnostics for this slice.
          </p>
        ) : (
          <ul className="space-y-2">
            {sliceDiagnostics.map((diag, idx) => {
              const isError = diag.severity === 'error';
              return (
                <li
                  key={`${diag.code}-${diag.entity}-${idx}`}
                  className={
                    isError
                      ? 'rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs'
                      : 'rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs'
                  }
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={
                        isError
                          ? 'rounded bg-rose-500/20 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-[10px] text-rose-200'
                          : 'rounded bg-amber-500/20 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-[10px] text-amber-200'
                      }
                    >
                      {diag.severity}
                    </span>
                    <code className="font-mono font-semibold text-slate-100">{diag.code}</code>
                    <span className="font-mono text-[11px] text-slate-400">{diag.entity}</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-200">{diag.message}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
