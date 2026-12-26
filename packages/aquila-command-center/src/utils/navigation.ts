import type { AquilaModel } from '../types/aquila';
import { formatEntityTitle, getSliceDisplayTitle } from './format';

export type DetailSubView = 'overview' | 'internals';

export type AquilaRoute =
  | { screen: 'cto'; nodeId?: string | null }
  | { screen: 'purposes' }
  | { screen: 'purpose'; purposeId: string; useCaseId?: string | null }
  | { screen: 'queue'; workOrderId?: string | null }
  | { screen: 'governance' }
  | { screen: 'slice'; sliceName: string; subView: DetailSubView }
  | { screen: 'capability'; sliceName: string; capabilitySlug: string; subView: DetailSubView }
  | { screen: 'plugin'; pluginId: string };

export function serializeRoute(route: AquilaRoute): string {
  switch (route.screen) {
    case 'cto':
      return route.nodeId ? `#cto?node=${encodeURIComponent(route.nodeId)}` : '#cto';
    case 'purposes':
      return '#purposes';
    case 'purpose':
      return route.useCaseId
        ? `#purpose/${encodeURIComponent(route.purposeId)}?uc=${encodeURIComponent(route.useCaseId)}`
        : `#purpose/${encodeURIComponent(route.purposeId)}`;
    case 'queue':
      return route.workOrderId ? `#queue?wo=${encodeURIComponent(route.workOrderId)}` : '#queue';
    case 'governance':
      return '#governance';
    case 'slice':
      return route.subView === 'internals'
        ? `#slice/${encodeURIComponent(route.sliceName)}/internals`
        : `#slice/${encodeURIComponent(route.sliceName)}`;
    case 'capability':
      return route.subView === 'internals'
        ? `#capability/${encodeURIComponent(route.sliceName)}/${encodeURIComponent(route.capabilitySlug)}/internals`
        : `#capability/${encodeURIComponent(route.sliceName)}/${encodeURIComponent(route.capabilitySlug)}`;
    case 'plugin':
      return `#plugin/${encodeURIComponent(route.pluginId)}`;
  }
}

export function parseHashToRoute(rawHash: string): AquilaRoute | null {
  const clean = rawHash.replace(/^#\/?/, '').trim();
  if (!clean) return null;

  const [pathPart, queryPart = ''] = clean.split('?');
  const params = new URLSearchParams(queryPart);
  const segments = pathPart
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });

  if (segments.length === 0) return null;

  const head = segments[0];
  if (head === 'cto') {
    return { screen: 'cto', nodeId: params.get('node') || segments[1] || null };
  }
  if (head === 'purposes' || head === 'cpo') {
    const legacyPurpose = params.get('purpose') || segments[1] || null;
    if (legacyPurpose) {
      return { screen: 'purpose', purposeId: legacyPurpose, useCaseId: params.get('uc') || null };
    }
    return { screen: 'purposes' };
  }
  if (head === 'purpose' && segments[1]) {
    return {
      screen: 'purpose',
      purposeId: segments[1],
      useCaseId: params.get('uc') || segments[2] || null,
    };
  }
  if (head === 'queue') {
    return { screen: 'queue', workOrderId: params.get('wo') || segments[1] || null };
  }
  if (head === 'governance') {
    return { screen: 'governance' };
  }
  if (head === 'slice' && segments[1]) {
    const subView: DetailSubView = segments[2] === 'internals' ? 'internals' : 'overview';
    return { screen: 'slice', sliceName: segments[1], subView };
  }
  if (head === 'capability' && segments[1] && segments[2]) {
    const subView: DetailSubView = segments[3] === 'internals' ? 'internals' : 'overview';
    return {
      screen: 'capability',
      sliceName: segments[1],
      capabilitySlug: segments[2],
      subView,
    };
  }
  if (head === 'plugin' && segments[1]) {
    return { screen: 'plugin', pluginId: segments[1] };
  }
  return null;
}

export function routesEqual(a: AquilaRoute, b: AquilaRoute): boolean {
  return serializeRoute(a) === serializeRoute(b);
}

export function describeRoute(route: AquilaRoute, model: AquilaModel | null): string {
  switch (route.screen) {
    case 'cto': {
      if (!route.nodeId) return 'CTO';
      if (route.nodeId === '__host_shell__') return 'CTO · Host Glue';
      if (route.nodeId.startsWith('lib:')) {
        return `CTO · ${formatEntityTitle(route.nodeId.slice(4))}`;
      }
      const sl = model?.slices.find((s) => s.slice === route.nodeId);
      return `CTO · ${getSliceDisplayTitle(sl, route.nodeId)}`;
    }
    case 'purposes':
      return 'Purposes';
    case 'purpose': {
      const p = model?.purposes.find((x) => x.id === route.purposeId);
      const title = p ? p.title : formatEntityTitle(route.purposeId);
      if (route.useCaseId) {
        const uc = p?.useCases.find((u) => u.id === route.useCaseId);
        const ucTitle = uc ? uc.title : formatEntityTitle(route.useCaseId);
        return `Purpose: ${title} · ${ucTitle}`;
      }
      return `Purpose: ${title}`;
    }
    case 'queue':
      return 'Execution Queue';
    case 'governance':
      return 'Governance & DB Atlas';
    case 'slice': {
      const sl = model?.slices.find((s) => s.slice === route.sliceName);
      const title = getSliceDisplayTitle(sl, route.sliceName);
      return route.subView === 'internals' ? `Slice: ${title} · Internals` : `Slice: ${title}`;
    }
    case 'capability': {
      const sl = model?.slices.find((s) => s.slice === route.sliceName);
      const cap = sl?.capabilities.find((c) => c.capability === route.capabilitySlug);
      const title = cap ? cap.title : formatEntityTitle(route.capabilitySlug);
      return route.subView === 'internals' ? `Capability: ${title} · Internals` : `Capability: ${title}`;
    }
    case 'plugin':
      return `Plugin · ${formatEntityTitle(route.pluginId)}`;
  }
}
