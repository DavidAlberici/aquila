import type React from 'react';
import type { AquilaModel } from '../types/aquila';

export interface AquilaPluginContext {
  model: AquilaModel;
  theme: 'dark' | 'light';
  onNavigateToSlice: (sliceName: string) => void;
  onNavigateToIntention: (intentionId: string) => void;
}

export interface AquilaDiagramPlugin {
  /** Unique kebab-case plugin identifier */
  id: string;
  /** Navigation tab title shown in the Command Center top bar */
  tabLabel: string;
  /** Short badge shown inside the tab (defaults to "PLUGIN") */
  badge?: string;
  /** Brief description of what this plugin visualizes */
  description: string;
  /** Predicate deciding whether this plugin applies to the currently scanned repo */
  appliesTo: (model: AquilaModel) => boolean;
  /** React view component rendered when the plugin tab is active */
  Component: React.FC<AquilaPluginContext>;
}
