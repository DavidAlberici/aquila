import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AquilaModel,
  Diagnostic,
  LayoutPositions,
  NodePosition,
} from '../aquila-libraries/aquila_schema/index.js';
import { CtoSliceMap } from '../aquila-slices/cto_slice_map/index.js';
import { CpoIntentionsScreen } from '../aquila-slices/cpo_intentions/index.js';
import { QueueBoardScreen } from '../aquila-slices/queue_board/index.js';

type ActiveTab = 'map' | 'intentions' | 'queue';
type WatcherStatus = 'connecting' | 'live' | 'reconnecting';

const LAYOUT_SAVE_DEBOUNCE_MS = 250;

export function App(): React.JSX.Element {
  const [model, setModel] = useState<AquilaModel | null>(null);
  const [layoutPositions, setLayoutPositions] = useState<LayoutPositions>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [focusedSlice, setFocusedSlice] = useState<string | null>(null);
  const [sliceFilter, setSliceFilter] = useState<string | null>(null);

  const [watcherStatus, setWatcherStatus] = useState<WatcherStatus>('connecting');
  const [lintOpen, setLintOpen] = useState<boolean>(false);

  const latestLayoutRef = useRef<LayoutPositions>({});
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lintPopoverRef = useRef<HTMLDivElement | null>(null);

  const fetchModel = useCallback(async () => {
    const response = await fetch('/api/model', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Failed to load model (HTTP ${response.status})`);
    }
    const data = (await response.json()) as AquilaModel;
    setModel(data);
    setLoadError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial(): Promise<void> {
      try {
        const [modelRes, layoutRes] = await Promise.all([
          fetch('/api/model', { cache: 'no-store' }),
          fetch('/api/layout', { cache: 'no-store' }),
        ]);

        if (!modelRes.ok) {
          throw new Error(`Failed to load model (HTTP ${modelRes.status})`);
        }
        const modelData = (await modelRes.json()) as AquilaModel;
        const layoutData = layoutRes.ok
          ? ((await layoutRes.json()) as LayoutPositions)
          : {};

        if (!cancelled) {
          setModel(modelData);
          setLayoutPositions(layoutData);
          latestLayoutRef.current = layoutData;
          setLoadError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to connect to Aquila server.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof EventSource === 'undefined') {
      return;
    }

    const source = new EventSource('/api/events');

    const handleOpen = () => {
      setWatcherStatus('live');
    };

    const handleModelUpdated = () => {
      setWatcherStatus('live');
      void fetchModel().catch(() => {
        // Keep current model visible; next heartbeat/event will retry.
      });
    };

    const handleError = () => {
      setWatcherStatus('reconnecting');
    };

    source.addEventListener('open', handleOpen);
    source.addEventListener('model-updated', handleModelUpdated);
    source.addEventListener('error', handleError);

    return () => {
      source.removeEventListener('open', handleOpen);
      source.removeEventListener('model-updated', handleModelUpdated);
      source.removeEventListener('error', handleError);
      source.close();
    };
  }, [fetchModel]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!lintOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLintOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        lintPopoverRef.current &&
        !lintPopoverRef.current.contains(event.target as Node)
      ) {
        setLintOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [lintOpen]);

  const handleLayoutChange = useCallback(
    (scopeKey: string, positions: Record<string, NodePosition>) => {
      setLayoutPositions((prev) => {
        const next: LayoutPositions = {
          ...prev,
          [scopeKey]: {
            ...(prev[scopeKey] ?? {}),
            ...positions,
          },
        };
        latestLayoutRef.current = next;
        return next;
      });

      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        void fetch('/api/layout', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(latestLayoutRef.current),
        }).catch(() => {
          // Non-fatal: layout remains in memory for the current session.
        });
      }, LAYOUT_SAVE_DEBOUNCE_MS);
    },
    [],
  );

  const handleOpenSliceWork = useCallback((sliceName: string) => {
    setSliceFilter(sliceName);
    setActiveTab('queue');
  }, []);

  const handleOpenSliceInMap = useCallback((sliceName: string) => {
    setFocusedSlice(sliceName);
    setActiveTab('map');
  }, []);

  const handleClearSliceFilter = useCallback(() => {
    setSliceFilter(null);
  }, []);

  const activeWorkCount = useMemo(() => {
    if (!model) return 0;
    return model.meta.stats.queue.active;
  }, [model]);

  const diagnostics = model?.diagnostics ?? [];
  const errorCount = useMemo(
    () => diagnostics.filter((d) => d.severity === 'error').length,
    [diagnostics],
  );
  const warningCount = useMemo(
    () => diagnostics.filter((d) => d.severity === 'warning').length,
    [diagnostics],
  );

  const watcherDotClass =
    watcherStatus === 'live'
      ? 'bg-emerald-500'
      : watcherStatus === 'reconnecting'
        ? 'bg-amber-400 animate-pulse'
        : 'bg-slate-400 animate-pulse';

  const watcherLabel =
    watcherStatus === 'live'
      ? 'Live file watcher connected'
      : watcherStatus === 'reconnecting'
        ? 'Reconnecting to file watcher...'
        : 'Connecting to file watcher...';

  const lintPillClass =
    errorCount > 0
      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
      : warningCount > 0
        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100';

  const lintPillText =
    errorCount > 0
      ? `${errorCount} ${errorCount === 1 ? 'error' : 'errors'}${warningCount > 0 ? ` · ${warningCount} warn` : ''}`
      : warningCount > 0
        ? `0 errors · ${warningCount} warn`
        : '0 errors';

  return (
    <div className="flex h-full flex-col bg-slate-50 text-slate-900">
      <header className="relative z-30 flex h-13 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-semibold tracking-tight text-white"
            aria-hidden="true"
          >
            AQ
          </span>
          <span className="truncate text-sm font-semibold text-slate-900">
            {model?.meta.repoName ?? 'Aquila'}
          </span>
        </div>

        <nav
          role="tablist"
          aria-label="Aquila views"
          className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'map'}
            onClick={() => setActiveTab('map')}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              activeTab === 'map'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            CTO Slice Map
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'intentions'}
            onClick={() => setActiveTab('intentions')}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              activeTab === 'intentions'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            CPO Intentions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'queue'}
            onClick={() => setActiveTab('queue')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition ${
              activeTab === 'queue'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Work Board</span>
            {activeWorkCount > 0 && (
              <span
                data-testid="active-work-badge"
                className="inline-flex min-w-[1.125rem] items-center justify-center rounded-full bg-indigo-100 px-1.5 py-0.25 text-[10px] font-semibold text-indigo-700"
              >
                {activeWorkCount}
              </span>
            )}
          </button>
        </nav>

        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1.5 text-xs text-slate-500"
            title={watcherLabel}
            aria-label={watcherLabel}
          >
            <span
              data-testid="watcher-status-dot"
              data-status={watcherStatus}
              className={`h-2 w-2 rounded-full ${watcherDotClass}`}
            />
            <span className="hidden sm:inline">
              {watcherStatus === 'live'
                ? 'Live'
                : watcherStatus === 'reconnecting'
                  ? 'Reconnecting'
                  : 'Connecting'}
            </span>
          </div>

          <div ref={lintPopoverRef} className="relative">
            <button
              type="button"
              data-testid="lint-health-pill"
              onClick={() => setLintOpen((prev) => !prev)}
              aria-expanded={lintOpen}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${lintPillClass}`}
            >
              <span>{lintPillText}</span>
            </button>

            {lintOpen && (
              <div
                role="dialog"
                aria-label="Governance lint diagnostics"
                className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
              >
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Governance Diagnostics
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {errorCount} errors · {warningCount} warnings
                  </span>
                </div>
                {diagnostics.length === 0 ? (
                  <p className="py-2 text-xs text-emerald-700">
                    All Aquila governance contracts passed with 0 errors and 0 warnings.
                  </p>
                ) : (
                  <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {diagnostics.map((diag: Diagnostic, idx: number) => (
                      <li
                        key={`${diag.code}-${diag.entity}-${idx}`}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              diag.severity === 'error'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {diag.severity}
                          </span>
                          <code className="text-[11px] font-medium text-slate-700">
                            {diag.code}
                          </code>
                        </div>
                        <p className="mt-1 text-slate-700">{diag.message}</p>
                        {diag.entity && (
                          <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                            {diag.entity}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {loading ? (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
            Loading Aquila architecture model...
          </div>
        ) : loadError || !model ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-medium text-rose-700">
              {loadError ?? 'No Aquila model available.'}
            </p>
            <button
              type="button"
              onClick={() => void fetchModel()}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        ) : activeTab === 'map' ? (
          <div className="relative min-h-0 flex-1">
            <CtoSliceMap
              model={model}
              layoutPositions={layoutPositions}
              focusedSlice={focusedSlice}
              onLayoutChange={handleLayoutChange}
              onOpenSliceWork={handleOpenSliceWork}
            />
          </div>
        ) : activeTab === 'intentions' ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <CpoIntentionsScreen
              model={model}
              onOpenSliceInMap={handleOpenSliceInMap}
            />
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <QueueBoardScreen
              model={model}
              sliceFilter={sliceFilter}
              onClearSliceFilter={handleClearSliceFilter}
              onOpenSliceInMap={handleOpenSliceInMap}
            />
          </div>
        )}
      </main>
    </div>
  );
}
