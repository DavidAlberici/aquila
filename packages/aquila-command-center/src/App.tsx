import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CpoIntentionsDashboard } from './components/CpoIntentionsDashboard';
import { CtoTopologyDashboard } from './components/CtoTopologyDashboard';
import { GovernanceAtlasView } from './components/GovernanceAtlasView';
import { resolveActivePlugins } from './plugins/registry';
import type { AquilaModel } from './types/aquila';

export const App: React.FC = () => {
  const [model, setModel] = useState<AquilaModel | null>(() => window.__AQUILA_MODEL__ ?? null);
  const [loading, setLoading] = useState<boolean>(() => !window.__AQUILA_MODEL__);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  const [activeScreen, setActiveScreen] = useState<string>('cto');
  const [selectedTopologyNode, setSelectedTopologyNode] = useState<string | null>(null);
  const [selectedIntentionId, setSelectedIntentionId] = useState<string | null>(null);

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

  // Pick a helpful initial focal slice on first load so animated dependency edges immediately shine
  useEffect(() => {
    if (model && selectedTopologyNode === null && model.slices.length > 0) {
      const preferred =
        model.slices.find((s) => s.db_prefix === null && s.calls.length >= 4) ||
        model.slices.find((s) => s.calls.length >= 3) ||
        model.slices[0];
      if (preferred) setSelectedTopologyNode(preferred.slice);
    }
  }, [model]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const activePlugins = useMemo(() => (model ? resolveActivePlugins(model) : []), [model]);

  const handleNavigateToSlice = useCallback((sliceName: string) => {
    setSelectedTopologyNode(sliceName);
    setActiveScreen('cto');
  }, []);

  const handleNavigateToIntention = useCallback((intentionId: string) => {
    setSelectedIntentionId(intentionId);
    setActiveScreen('cpo');
  }, []);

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
  const activePlugin = activePlugins.find((p) => `plugin:${p.id}` === activeScreen) ?? null;

  return (
    <div className="aq-shell">
      {/* Sticky Command Center Header */}
      <header className="aq-topbar">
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
              Aquila {model.meta.aquilaVersion} · Generated {new Date(model.meta.generatedAt).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Screen Navigation (Official Aquila Screens + Dedicated Repo Plugins) */}
        <nav className="aq-nav" aria-label="Command Center Screens">
          <button
            type="button"
            className={`aq-tab ${activeScreen === 'cto' ? 'active' : ''}`}
            onClick={() => setActiveScreen('cto')}
          >
            CTO Dashboard
            <span className="aq-tab-badge">TOPOLOGY</span>
          </button>
          <button
            type="button"
            className={`aq-tab ${activeScreen === 'cpo' ? 'active' : ''}`}
            onClick={() => setActiveScreen('cpo')}
          >
            CPO Dashboard
            <span className="aq-tab-badge">{st.intentions}</span>
          </button>

          {activePlugins.map((plugin) => {
            const key = `plugin:${plugin.id}`;
            return (
              <button
                key={key}
                type="button"
                className={`aq-tab ${activeScreen === key ? 'active' : ''}`}
                onClick={() => setActiveScreen(key)}
                title={plugin.description}
              >
                {plugin.tabLabel}
                <span className="aq-tab-badge">{plugin.badge || 'PLUGIN'}</span>
              </button>
            );
          })}

          <button
            type="button"
            className={`aq-tab ${activeScreen === 'governance' ? 'active' : ''}`}
            onClick={() => setActiveScreen('governance')}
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
        {/* Compact KPI Telemetry Strip */}
        <section className="aq-kpi-strip">
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Product Intentions</span>
            <span className="aq-kpi-val mono">{st.intentions}</span>
          </div>
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Vertical Slices</span>
            <span className="aq-kpi-val mono">{st.slices}</span>
          </div>
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Capabilities</span>
            <span className="aq-kpi-val mono">{st.capabilities}</span>
          </div>
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Horizontal Libs</span>
            <span className="aq-kpi-val mono">{st.libraries}</span>
          </div>
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Isolated DB Tables</span>
            <span className="aq-kpi-val mono">{st.dbTables}</span>
          </div>
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Work Orders</span>
            <span className="aq-kpi-val mono">{st.workOrders}</span>
          </div>
          <div className="aq-kpi">
            <span className="aq-kpi-lbl">Governance Lint</span>
            <span
              className="aq-kpi-val mono"
              style={{ color: st.errors === 0 ? 'var(--success)' : 'var(--error)' }}
            >
              {st.errors === 0 ? 'PASS' : `${st.errors} ERR`}
            </span>
          </div>
        </section>

        {/* Active Screen */}
        {activeScreen === 'cto' && (
          <CtoTopologyDashboard
            model={model}
            selectedNodeId={selectedTopologyNode}
            onSelectNode={setSelectedTopologyNode}
            onSelectIntention={handleNavigateToIntention}
          />
        )}

        {activeScreen === 'cpo' && (
          <CpoIntentionsDashboard
            model={model}
            selectedIntentionId={selectedIntentionId}
            onSelectIntention={setSelectedIntentionId}
            onNavigateToSlice={handleNavigateToSlice}
          />
        )}

        {activeScreen === 'governance' && (
          <GovernanceAtlasView model={model} onNavigateToSlice={handleNavigateToSlice} />
        )}

        {activePlugin && (
          <activePlugin.Component
            model={model}
            theme={theme}
            onNavigateToSlice={handleNavigateToSlice}
            onNavigateToIntention={handleNavigateToIntention}
          />
        )}
      </main>
    </div>
  );
};
