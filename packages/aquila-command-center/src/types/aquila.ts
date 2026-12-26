export interface AquilaCallRef {
  slice: string;
  symbols: string[];
}

export interface AquilaPolicy {
  preset: 'fully-automated' | 'migration-gated' | 'plan-gated' | 'locked' | string;
  instructions: string[];
}

export interface AquilaDbColumn {
  name: string;
  type: string;
  description: string;
}

export interface AquilaDbTable {
  name: string;
  prefixMatch: boolean;
  columns: AquilaDbColumn[];
}

export interface AquilaUseCase {
  id: string;
  code: string;
  purposeId: string;
  title: string;
  summary: string;
  actor: string | null;
  acceptance: string[];
  enablingCapabilities: string[];
  enablingSliceNames: string[];
}

export interface AquilaCapability {
  capability: string;
  title: string;
  slice: string;
  summary: string;
  purposes: string[];
  useCases: string[];
  resolvedPurposes: string[];
  exports: string[];
  calls: AquilaCallRef[];
  isPlanOnly: boolean;
  filePath: string;
  routes: string[];
  flowAndPayloads: string;
  rulesAndEdgeCases: string;
  interfaceAndHostGlue: string;
  body?: string;
  frontmatter?: Record<string, unknown>;
}

export interface AquilaSlice {
  slice: string;
  title?: string;
  folder: string;
  filePath: string;
  summary: string;
  parent: string | null;
  children: string[];
  calls: AquilaCallRef[];
  libraries: string[];
  db_prefix: string | null;
  policy: AquilaPolicy;
  activePlan: boolean;
  isPlanOnly: boolean;
  exports: string[];
  routes: string[];
  capabilities: AquilaCapability[];
  dbTables: AquilaDbTable[];
  domain: string;
  database: string;
  nfr: string;
}

export interface AquilaLibrary {
  library: string;
  folder: string;
  filePath: string;
  summary: string;
  scope: 'frontend' | 'backend' | 'universal' | string;
  libraries: string[];
  exports: string[];
  policy: AquilaPolicy;
  activePlan: boolean;
  purpose: string;
  api: string;
  nfr: string;
}

export interface AquilaPurpose {
  id: string;
  code: string;
  title: string;
  summary: string;
  parent: string | null;
  children: string[];
  depth: number;
  ancestors: string[];
  own_capabilities: boolean;
  source: 'catalog' | 'derived' | string;
  useCases: AquilaUseCase[];
  totalUseCaseCount: number;
  actors: string[];
  directCapabilities: string[];
  enablingCapabilities: string[];
  enablingSliceNames: string[];
}

export interface AquilaQueueItem {
  id: string;
  fileName: string;
  filePath: string;
  status: 'queue' | 'in-progress' | 'human-in-the-loop' | 'completed' | string;
  title: string;
  dependsOn: string | null;
  targetSlices: string[];
  targetLibraries: string[];
  summarySection: string;
  body?: string;
}

export interface AquilaDiagnostic {
  severity: 'error' | 'warning' | string;
  code: string;
  entity: string;
  message: string;
}

export interface AquilaHostGlue {
  appFilePath: string;
  routes: string[];
  mountedSlices: string[];
}

export interface AquilaModel {
  meta: {
    aquilaVersion: string;
    repoName: string;
    scannedRoot: string;
    generatedAt: string;
    purposesVision: string;
    defaultOwnCapabilities: boolean;
    actors: string[];
    stackSummary: string;
    stats: {
      purposes: number;
      useCases: number;
      slices: number;
      libraries: number;
      capabilities: number;
      dbTables: number;
      workOrders: number;
      errors: number;
      warnings: number;
    };
  };
  hostGlue: AquilaHostGlue | null;
  purposes: AquilaPurpose[];
  slices: AquilaSlice[];
  libraries: AquilaLibrary[];
  queueItems: AquilaQueueItem[];
  diagnostics: AquilaDiagnostic[];
}

declare global {
  interface Window {
    __AQUILA_MODEL__?: AquilaModel | null;
  }
}
