import type { AquilaModel } from '../types/aquila';
import type { AquilaDiagramPlugin } from './types';

/**
 * Installed Aquila Command Center Diagram Plugins.
 *
 * Downstream repositories can drop custom domain diagram plugins into `src/plugins/<name>/`
 * and register them here. Each plugin decides via `appliesTo(model)` whether it activates
 * for the currently scanned repository, keeping the core CTO & CPO Dashboards 100% generic.
 */
export const REGISTERED_PLUGINS: AquilaDiagramPlugin[] = [];

export function resolveActivePlugins(model: AquilaModel): AquilaDiagramPlugin[] {
  return REGISTERED_PLUGINS.filter((plugin) => {
    try {
      return plugin.appliesTo(model);
    } catch {
      return false;
    }
  });
}
