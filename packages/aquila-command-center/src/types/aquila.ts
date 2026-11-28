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

export interface AquilaCapability {
  capability: string;
  title: string;
  slice: string;
  summary: string;
  intentions: string[];
  exports: string[];
  calls: AquilaCallRef[];
  isPlanOnly: boolean;
  filePath: string;
  routes: string[];
  flowAndPayloads: string;
  rulesAndEdgeCases: string;
  interfaceAndHostGlue: string;
}

export interface AquilaSlice {
  slice: string;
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

export interface AquilaIntention {
  id: string;
  title: string;
  summary: string;
  personas: string[];
  source: 'catalog' | 'derived' | string;
  enablingSlices: string[];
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
    intentionsVision: string;
    stackSummary: string;
    stats: {
      intentions: number;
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
  intentions: AquilaIntention[];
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
