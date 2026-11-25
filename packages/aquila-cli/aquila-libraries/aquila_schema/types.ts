// @aquila-library aquila_schema

import type { POLICY_PRESETS } from './constants.js';

export type PolicyPreset = (typeof POLICY_PRESETS)[number];

export interface PolicyConfig {
  preset: PolicyPreset;
  instructions: string[];
}

export interface CallReference {
  slice: string;
  symbols: string[];
  relation?: 'parent' | 'child' | 'sibling' | 'cousin' | 'self' | 'missing';
}

export interface InboundCallReference {
  slice: string;
  symbols: string[];
  relation: 'parent' | 'child' | 'sibling' | 'cousin';
}

export interface DbColumnSpec {
  name: string;
  type: string;
  constraints: string;
  description: string;
}

export interface DbTableSpec {
  name: string;
  description: string;
  prefixMatch: boolean;
  columns: DbColumnSpec[];
}

export interface NfrItem {
  category: string;
  text: string;
}

export interface CapabilitySpec {
  capability: string;
  title: string;
  slice: string;
  summary: string;
  intentions: string[];
  exports: string[];
  calls: CallReference[];
  isPlanOnly: boolean;
  filePath: string;
  flowMarkdown: string;
  rulesMarkdown: string;
  interfaceMarkdown: string;
}

export interface SliceWorkStatus {
  hasUpcoming: boolean;
  topStatus: 'human-in-the-loop' | 'in-progress' | 'queue' | 'plan-only' | null;
  directCount: number;
  descendantCount: number;
  totalActiveCount: number;
  directOrderIds: string[];
  descendantOrderIds: string[];
  hasDirectPlan: boolean;
  descendantPlanSlices: string[];
}

export interface SliceNode {
  slice: string;
  folder: string;
  filePath: string;
  summary: string;
  parent: string | null;
  children: string[];
  calls: CallReference[];
  libraries: string[];
  db_prefix: string | null;
  policy: PolicyConfig;
  isPlanOnly: boolean;
  activePlans: string[];
  exports: string[];
  inboundCalls: InboundCallReference[];
  capabilities: CapabilitySpec[];
  domainMarkdown: string;
  capabilitiesMarkdown: string;
  databaseMarkdown: string;
  dbTables: DbTableSpec[];
  nfrMarkdown: string;
  nfrItems: NfrItem[];
  workStatus: SliceWorkStatus;
}

export interface LibrarySpec {
  library: string;
  folder: string;
  filePath: string;
  summary: string;
  scope: 'frontend' | 'backend' | 'universal' | (string & {});
  libraries: string[];
  exports: string[];
  policy: PolicyConfig;
  activePlan: boolean;
  purposeMarkdown: string;
  apiMarkdown: string;
  nfrMarkdown: string;
  nfrItems: NfrItem[];
}

export interface IntentionEntry {
  id: string;
  title: string;
  summary: string;
  source: 'catalog' | 'derived';
  capabilityCount: number;
  enablingSlices: Array<{
    slice: string;
    capabilities: string[];
  }>;
}

export type WorkOrderStatus = 'queue' | 'in-progress' | 'human-in-the-loop' | 'completed';

export type WorkOrderGateTag = 'APPROVAL_NEEDED' | 'ERROR' | null;

export interface WorkOrderItem {
  id: string;
  fileName: string;
  filePath: string;
  status: WorkOrderStatus;
  gateTag: WorkOrderGateTag;
  title: string;
  summary: string;
  createdBy: string;
  targetSlices: string[];
  targetLibraries: string[];
  dependsOn: string | null;
  resumeBranch: string | null;
  objectiveMarkdown: string;
  specsMarkdown: string;
  glueMarkdown: string;
  decisionsMarkdown: string;
  receiptMarkdown: string;
}

export interface QueueSnapshot {
  hasQueueDir: boolean;
  items: WorkOrderItem[];
}

export type DiagnosticSeverity = 'error' | 'warning';

export interface Diagnostic {
  severity: DiagnosticSeverity;
  code: string;
  entity: string;
  message: string;
}

export interface RepoStats {
  intentions: number;
  slices: number;
  rootSlices: number;
  capabilities: number;
  libraries: number;
  dbTables: number;
  queue: {
    total: number;
    queue: number;
    inProgress: number;
    hitl: number;
    completed: number;
    active: number;
  };
  errors: number;
  warnings: number;
}

export interface RepoMeta {
  aquilaVersion: string;
  repoName: string;
  scannedRoot: string;
  slicesDir: string;
  usedDefaultFallback?: boolean;
  hasIntentionsCatalog: boolean;
  hasQueueDir: boolean;
  intentionsVisionMarkdown: string;
  generatedAt: string;
  stats: RepoStats;
}

export interface AquilaModel {
  meta: RepoMeta;
  intentions: IntentionEntry[];
  slices: SliceNode[];
  libraries: LibrarySpec[];
  queue: QueueSnapshot;
  diagnostics: Diagnostic[];
}

export interface NodePosition {
  x: number;
  y: number;
}

export type LayoutPositions = Record<string, Record<string, NodePosition>>;

export type ConnectionTier = 1 | 2 | 3;
