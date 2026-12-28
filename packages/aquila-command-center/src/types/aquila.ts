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
  personas?: string[];
}

export interface AquilaPersona {
  persona: string;
  title: string;
  actor: string | null;
  summary: string;
  focusUseCases: string[];
  resolvedUseCases: string[];
  coverage: 'focus' | 'actor' | 'all' | string;
  filePath: string;
  profile: string;
  heuristics: string;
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

export type AquilaQueueStatus = 'pending' | 'in-progress' | 'done';

export interface AquilaQueueItem {
  id: string;
  fileName: string;
  filePath: string;
  /** Target queue folder: an agent id (e.g. `cto`, `cteo`, `persona-qa`) or `human`. */
  queue: string;
  status: AquilaQueueStatus | string;
  from: string | null;
  to: string | null;
  type: 'proposal' | 'bug-report' | 'question' | 'work-order' | 'hitl-escalation' | string | null;
  threadId: string | null;
  turn: number | null;
  maxTurns: number | null;
  audience: 'product' | 'tech' | 'any' | string | null;
  reason: string | null;
  returnTo: string | null;
  relatedPurposes: string[];
  relatedUseCases: string[];
  createdAt: string | null;
  title: string;
  dependsOn: string[];
  targetSlices: string[];
  targetLibraries: string[];
  resumeBranch: string | null;
  legacy: boolean;
  summarySection: string;
  body?: string;
  frontmatter?: Record<string, unknown>;
}

export interface AquilaFlowAgent {
  id: string;
  skill: string;
  layer: string;
  trigger: string;
  canMessage: string[];
  usesWorktree: boolean;
  poll: boolean;
  counts: { pending: number; 'in-progress': number; done: number };
}

export interface AquilaFlow {
  mode: 'core-only' | 'flow';
  preset: string | null;
  worktree: string | null;
  branch: string | null;
  legacy: boolean;
  configPath: string | null;
  agents: AquilaFlowAgent[];
  human: { pending: number; done: number };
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
    flowMode: 'core-only' | 'flow';
    stats: {
      purposes: number;
      useCases: number;
      personas: number;
      slices: number;
      libraries: number;
      capabilities: number;
      dbTables: number;
      workOrders: number;
      queueItems: number;
      humanPending: number;
      errors: number;
      warnings: number;
    };
  };
  hostGlue: AquilaHostGlue | null;
  purposes: AquilaPurpose[];
  personas: AquilaPersona[];
  slices: AquilaSlice[];
  libraries: AquilaLibrary[];
  flow: AquilaFlow;
  queueItems: AquilaQueueItem[];
  diagnostics: AquilaDiagnostic[];
}

declare global {
  interface Window {
    __AQUILA_MODEL__?: AquilaModel | null;
  }
}
