import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CapabilityDetailView } from './components/CapabilityDetailView';
import { PurposesDashboard } from './components/PurposesDashboard';
import { CtoTopologyDashboard } from './components/CtoTopologyDashboard';
import { ExecutionQueueView } from './components/ExecutionQueueView';
import { GovernanceAtlasView } from './components/GovernanceAtlasView';
import { PurposeDetailView } from './components/PurposeDetailView';
import { SliceDetailView } from './components/SliceDetailView';
import { resolveActivePlugins } from './plugins/registry';
import type { AquilaModel } from './types/aquila';
import {
  type AquilaRoute,
  type DetailSubView,
  describeRoute,
  parseHashToRoute,
  routesEqual,
  serializeRoute,
} from './utils/navigation';

export const App: React.FC = () => {
  const [model, setModel] = useState<AquilaModel | null>(() => window.__AQUILA_MODEL__ ?? null);
  const [loading, setLoading] = useState<boolean>(() => !window.__AQUILA_MODEL__);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const initialRoute = useMemo<AquilaRoute>(() => {
    if (typeof window === 'undefined') return { screen: 'cto', nodeId: null };
    return parseHashToRoute(window.location.hash) ?? { screen: 'cto', nodeId: null };
  }, []);

  const [navState, setNavState] = useState<{ entries: AquilaRoute[]; index: number }>(() => ({
    entries: [initialRoute],
    index: 0,
  }));

  const navStateRef = useRef(navState);
  navStateRef.current = navState;

  const currentRoute = navState.entries[navState.index] ?? { screen: 'cto', nodeId: null };
  const canGoBack = navState.index > 0;
  const canGoForward = navState.index + 1 < navState.entries.length;

  const backRouteLabel = useMemo(() => {
    if (navState.index <= 0) return null;
    return describeRoute(navState.entries[navState.index - 1], model);
  }, [navState, model]);

  const forwardRouteLabel = useMemo(() => {
    if (navState.index + 1 >= navState.entries.length) return null;
    return describeRoute(navState.entries[navState.index + 1], model);
  }, [navState, model]);

  const isDevLiveMode = useMemo(
    () => typeof window !== 'undefined' && window.location.protocol.startsWith('http'),
    [],
  );

  const fetchLiveModel = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/__aquila/model.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const fresh: AquilaModel = await res.json();
      setModel(fresh);
      setError(null);
    } catch (err) {
      if (!window.__AQUILA_MODEL__) {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!window.__AQUILA_MODEL__ && isDevLiveMode) {
      void fetchLiveModel();
    }
  }, [fetchLiveModel, isDevLiveMode]);

  // Pick a helpful initial focal slice on first CTO load without creating an extra history entry
  const didInitDefaultNode = useRef(false);
  useEffect(() => {
    if (didInitDefaultNode.current || !model || model.slices.length === 0) return;
    didInitDefaultNode.current = true;
    const state = navStateRef.current;
    if (
      state.entries.length === 1 &&
      state.entries[0].screen === 'cto' &&
      !state.entries[0].nodeId &&
      (!window.location.hash || window.location.hash === '#cto')
    ) {
      const preferred =
        model.slices.find((s) => s.db_prefix === null && s.calls.length >= 4) ||
        model.slices.find((s) => s.calls.length >= 3) ||
        model.slices[0];
      if (preferred) {
        const updated: AquilaRoute = { screen: 'cto', nodeId: preferred.slice };
        setNavState({ entries: [updated], index: 0 });
      }
    }
  }, [model]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Sync browser Back/Forward & manual hash edits with in-app navigation history
  useEffect(() => {
    const onHashChange = () => {
      const rawHash = window.location.hash;
      const state = navStateRef.current;
      const current = state.entries[state.index];
      const currentSerialized = serializeRoute(current);

      if (rawHash === currentSerialized || (!rawHash && current.screen === 'cto')) {
        return;
      }

      if (state.index > 0 && serializeRoute(state.entries[state.index - 1]) === rawHash) {
        setNavState((prev) => ({ ...prev, index: Math.max(0, prev.index - 1) }));
        return;
      }

      if (
        state.index + 1 < state.entries.length &&
        serializeRoute(state.entries[state.index + 1]) === rawHash
      ) {
        setNavState((prev) => ({
          ...prev,
          index: Math.min(prev.entries.length - 1, prev.index + 1),
        }));
        return;
      }

      for (let dist = 2; dist < state.entries.length; dist++) {
        const backIdx = state.index - dist;
        if (backIdx >= 0 && serializeRoute(state.entries[backIdx]) === rawHash) {
          setNavState((prev) => ({ ...prev, index: backIdx }));
          return;
        }
        const fwdIdx = state.index + dist;
        if (fwdIdx < state.entries.length && serializeRoute(state.entries[fwdIdx]) === rawHash) {
          setNavState((prev) => ({ ...prev, index: fwdIdx }));
          return;
        }
      }

      const parsed = parseHashToRoute(rawHash);
      if (parsed) {
        setNavState((prev) => {
          const nextEntries = [...prev.entries.slice(0, prev.index + 1), parsed];
          return { entries: nextEntries, index: nextEntries.length - 1 };
        });
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((nextRoute: AquilaRoute) => {
    const state = navStateRef.current;
    const cur = state.entries[state.index];
    if (cur && routesEqual(cur, nextRoute)) return;

    const shouldScrollTop =
      !cur ||
      cur.screen !== nextRoute.screen ||
      (nextRoute.screen === 'purpose' &&
        (cur.screen !== 'purpose' || cur.purposeId !== nextRoute.purposeId)) ||
      (nextRoute.screen === 'slice' &&
        (cur.screen !== 'slice' || cur.sliceName !== nextRoute.sliceName)) ||
      (nextRoute.screen === 'capability' &&
        (cur.screen !== 'capability' ||
          cur.sliceName !== nextRoute.sliceName ||
          cur.capabilitySlug !== nextRoute.capabilitySlug));

    const nextEntries = [...state.entries.slice(0, state.index + 1), nextRoute];
    const nextIndex = nextEntries.length - 1;
    const nextState = { entries: nextEntries, index: nextIndex };
    navStateRef.current = nextState;
    setNavState(nextState);

    const nextHash = serializeRoute(nextRoute);
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }

    if (shouldScrollTop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleGoBack = useCallback(() => {
    const state = navStateRef.current;
    if (state.index <= 0) return;
    const targetIdx = state.index - 1;
    const targetRoute = state.entries[targetIdx];

    if (typeof window !== 'undefined') {
      window.history.back();
      window.setTimeout(() => {
        if (navStateRef.current.index !== targetIdx) {
          const fallbackState = { entries: navStateRef.current.entries, index: targetIdx };
          navStateRef.current = fallbackState;
          setNavState(fallbackState);
          try {
            window.history.replaceState(null, '', serializeRoute(targetRoute));
          } catch {
            // Safe ignore on restricted file:// environments
          }
        }
      }, 75);
    }
  }, []);

  const handleGoForward = useCallback(() => {
    const state = navStateRef.current;
    if (state.index + 1 >= state.entries.length) return;
    const targetIdx = state.index + 1;
    const targetRoute = state.entries[targetIdx];

    if (typeof window !== 'undefined') {
      window.history.forward();
      window.setTimeout(() => {
        if (navStateRef.current.index !== targetIdx) {
          const fallbackState = { entries: navStateRef.current.entries, index: targetIdx };
          navStateRef.current = fallbackState;
          setNavState(fallbackState);
          try {
            window.history.replaceState(null, '', serializeRoute(targetRoute));
          } catch {
            // Safe ignore on restricted file:// environments
          }
        }
      }, 75);
    }
  }, []);

  // Keyboard shortcuts Alt+Left / Alt+Right for standalone HTML viewers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleGoBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        handleGoForward();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGoBack, handleGoForward]);

  const activePlugins = useMemo(() => (model ? resolveActivePlugins(model) : []), [model]);

  const handleOpenSlice = useCallback(
    (sliceName: string, subView: DetailSubView = 'overview') => {
      navigateTo({ screen: 'slice', sliceName, subView });
    },
    [navigateTo],
  );

  const handleOpenCapability = useCallback(
    (sliceName: string, capabilitySlug: string, subView: DetailSubView = 'overview') => {
      navigateTo({ screen: 'capability', sliceName, capabilitySlug, subView });
    },
    [navigateTo],
  );

  const handleLocateInTopology = useCallback(
    (nodeId?: string | null) => {
      navigateTo({ screen: 'cto', nodeId: nodeId ?? null });
    },
    [navigateTo],
  );

  const handleOpenPurpose = useCallback(
    (purposeId: string, useCaseId?: string | null) => {
      navigateTo({ screen: 'purpose', purposeId, useCaseId: useCaseId ?? null });
    },
    [navigateTo],
  );

  const handleOpenPurposeList = useCallback(() => {
    navigateTo({ screen: 'purposes' });
  }, [navigateTo]);

  if (loading && !model) {
    return (
      <div className="aq-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="mono" style={{ color: 'var(--muted)' }}>
          Scanning Aquila repository contracts...
        </div>
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="aq-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="aq-panel" style={{ padding: 20, maxWidth: 520 }}>
          <div style={{ fontWeight: 700, color: 'var(--error)', marginBottom: 8 }}>
            Failed to load Aquila Command Center model
          </div>
          <div className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
            {error || 'No window.__AQUILA_MODEL__ payload found.'}
          </div>
        </div>
      </div>
    );
  }

  const st = model.meta.stats;
  const activePlugin =
    currentRoute.screen === 'plugin'
      ? activePlugins.find((p) => p.id === currentRoute.pluginId) ?? null
      : null;

  const activeWorkOrdersAttention = model.queueItems.filter(
    (q) => (q.queue === 'human' && q.status === 'pending') || q.status === 'in-progress',
  ).length;
  const hasFlow = model.meta.flowMode === 'flow';

  return (
    <div className="aq-shell">
      {/* Sticky Command Center Header */}
      <header className="aq-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div className="aq-brand">
            <div className="aq-brand-mark">AQ</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Aquila Command Center</span>
                <span className="aq-pill mono" style={{ color: 'var(--primary)' }}>
                  {model.meta.repoName}
                </span>
              </div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                Aquila {model.meta.aquilaVersion} · Generated{' '}
                {new Date(model.meta.generatedAt).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Global Back / Forward Controls */}
          <div className="aq-history-group" role="group" aria-label="Navigation History">
            <button
              type="button"
              className="aq-history-btn"
              disabled={!canGoBack}
              onClick={handleGoBack}
              title={backRouteLabel ? `Back to ${backRouteLabel} (Alt+Left)` : 'No previous page'}
            >
              ← Back
            </button>
            <button
              type="button"
              className="aq-history-btn"
              disabled={!canGoForward}
              onClick={handleGoForward}
              title={forwardRouteLabel ? `Forward to ${forwardRouteLabel} (Alt+Right)` : 'No forward page'}
            >
              →
            </button>
          </div>
        </div>

        {/* Screen Navigation */}
        <nav className="aq-nav" aria-label="Command Center Screens">
          <button
            type="button"
            className={`aq-tab ${currentRoute.screen === 'cto' ? 'active' : ''}`}
            onClick={() =>
              navigateTo({
                screen: 'cto',
                nodeId: currentRoute.screen === 'cto' ? currentRoute.nodeId : null,
              })
            }
          >
            CTO Dashboard
            <span className="aq-tab-badge">TOPOLOGY</span>
          </button>

          <button
            type="button"
            className={`aq-tab ${currentRoute.screen === 'purposes' ? 'active' : ''}`}
            onClick={handleOpenPurposeList}
          >
            Purposes
            <span className="aq-tab-badge">
              {st.useCases > 0 ? `${st.purposes} · ${st.useCases} UC` : st.purposes}
            </span>
          </button>

          {hasFlow && (
            <button
              type="button"
              className={`aq-tab ${currentRoute.screen === 'queue' ? 'active' : ''}`}
              onClick={() =>
                navigateTo({
                  screen: 'queue',
                  workOrderId: currentRoute.screen === 'queue' ? currentRoute.workOrderId : null,
                })
              }
              title="Aquila Flow agent pipeline, per-agent queues, and the shared HITL inbox"
            >
              Flow &amp; Queues
              <span
                className="aq-tab-badge"
                style={
                  activeWorkOrdersAttention > 0 && currentRoute.screen !== 'queue'
                    ? { color: 'var(--warning)' }
                    : undefined
                }
              >
                {st.humanPending > 0 ? `${st.queueItems} · ${st.humanPending} HITL` : st.queueItems}
              </span>
            </button>
          )}

          {activePlugins.map((plugin) => (
            <button
              key={plugin.id}
              type="button"
              className={`aq-tab ${
                currentRoute.screen === 'plugin' && currentRoute.pluginId === plugin.id
                  ? 'active'
                  : ''
              }`}
              onClick={() => navigateTo({ screen: 'plugin', pluginId: plugin.id })}
              title={plugin.description}
            >
              {plugin.tabLabel}
              <span className="aq-tab-badge">{plugin.badge || 'PLUGIN'}</span>
            </button>
          ))}

          <button
            type="button"
            className={`aq-tab ${currentRoute.screen === 'governance' ? 'active' : ''}`}
            onClick={() => navigateTo({ screen: 'governance' })}
          >
            Governance &amp; DB Atlas
            <span
              className="aq-tab-badge"
              style={st.errors > 0 ? { color: 'var(--error)' } : undefined}
            >
              {st.errors === 0 ? 'PASS' : `${st.errors} ERR`}
            </span>
          </button>
        </nav>

        {/* Actions: Live Rescan (in dev server) + Theme Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isDevLiveMode && (
            <button type="button" className="aq-btn" onClick={() => void fetchLiveModel()}>
              ↻ Rescan Repo
            </button>
          )}
          <button
            type="button"
            className="aq-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="aq-main">
        {currentRoute.screen === 'cto' && (
          <CtoTopologyDashboard
            model={model}
            selectedNodeId={currentRoute.nodeId ?? null}
            onSelectNode={(nodeId) => navigateTo({ screen: 'cto', nodeId })}
            onSelectPurpose={handleOpenPurpose}
            onOpenSlicePage={(sliceName) => handleOpenSlice(sliceName, 'overview')}
            onOpenCapabilityPage={(sliceName, capSlug) =>
              handleOpenCapability(sliceName, capSlug, 'overview')
            }
          />
        )}

        {currentRoute.screen === 'purposes' && (
          <PurposesDashboard
            model={model}
            onOpenPurpose={handleOpenPurpose}
          />
        )}

        {currentRoute.screen === 'purpose' && (
          <PurposeDetailView
            model={model}
            purposeId={currentRoute.purposeId}
            focusedUseCaseId={currentRoute.useCaseId ?? null}
            onBackToList={handleOpenPurposeList}
            onOpenPurpose={handleOpenPurpose}
            onOpenCapability={(sliceName, capSlug) =>
              handleOpenCapability(sliceName, capSlug, 'overview')
            }
            onOpenSlice={(sliceName) => handleOpenSlice(sliceName, 'overview')}
          />
        )}

        {currentRoute.screen === 'queue' && hasFlow && (
          <ExecutionQueueView
            model={model}
            selectedWorkOrderId={currentRoute.workOrderId ?? null}
            onSelectWorkOrder={(workOrderId) => navigateTo({ screen: 'queue', workOrderId })}
            onOpenSlice={(sliceName) => handleOpenSlice(sliceName, 'overview')}
            onLocateSliceInTopology={(nodeId) => handleLocateInTopology(nodeId)}
            onOpenPurpose={handleOpenPurpose}
          />
        )}

        {currentRoute.screen === 'queue' && !hasFlow && (
          <div className="aq-panel" style={{ padding: 20, maxWidth: 640 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Aquila Core-Only repository</div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>
              This repository has no <span className="mono">agentic-development/</span> Aquila Flow queues, so there is no
              Flow &amp; Queues view. Explore the architecture and product atlas instead.
            </div>
            <button type="button" className="aq-btn" style={{ marginTop: 12 }} onClick={() => handleLocateInTopology(null)}>
              ← CTO Dashboard
            </button>
          </div>
        )}

        {currentRoute.screen === 'governance' && (
          <GovernanceAtlasView
            model={model}
            onNavigateToSlice={(sliceName) => handleOpenSlice(sliceName, 'internals')}
            onLocateInTopology={(sliceName) => handleLocateInTopology(sliceName)}
          />
        )}

        {currentRoute.screen === 'slice' && (
          <SliceDetailView
            model={model}
            sliceName={currentRoute.sliceName}
            subView={currentRoute.subView}
            onChangeSubView={(subView) =>
              navigateTo({ screen: 'slice', sliceName: currentRoute.sliceName, subView })
            }
            onOpenSlice={handleOpenSlice}
            onOpenCapability={handleOpenCapability}
            onOpenPurpose={handleOpenPurpose}
            onNavigateCto={(nodeId) => handleLocateInTopology(nodeId)}
          />
        )}

        {currentRoute.screen === 'capability' && (
          <CapabilityDetailView
            model={model}
            sliceName={currentRoute.sliceName}
            capabilitySlug={currentRoute.capabilitySlug}
            subView={currentRoute.subView}
            onChangeSubView={(subView) =>
              navigateTo({
                screen: 'capability',
                sliceName: currentRoute.sliceName,
                capabilitySlug: currentRoute.capabilitySlug,
                subView,
              })
            }
            onOpenSlice={handleOpenSlice}
            onOpenPurpose={handleOpenPurpose}
            onNavigateCto={(nodeId) => handleLocateInTopology(nodeId)}
          />
        )}

        {activePlugin && (
          <activePlugin.Component
            model={model}
            theme={theme}
            onNavigateToSlice={(sliceName) => handleOpenSlice(sliceName, 'overview')}
            onNavigateToPurpose={(purposeId) => handleOpenPurpose(purposeId)}
          />
        )}
      </main>
    </div>
  );
};
