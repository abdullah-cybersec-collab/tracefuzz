export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type TriageStatus = 'new' | 'triaging' | 'confirmed' | 'resolved' | 'duplicate';

export type RunStatus = 'running' | 'paused';

export interface FuzzRun {
  id: string;
  name: string;
  engine: string;
  language: string;
  status: RunStatus;
  execPerSec: number;
  totalExecs: number;
  coveragePct: number;
  edgesCovered: number;
  edgesTotal: number;
  corpusSize: number;
  uniqueCrashes: number;
  startedAt: string;
  lastTickAt: string;
}

export interface TelemetryPoint {
  timestamp: string;
  timeLabel: string;
  runId: string;
  execPerSec: number;
  coveragePct: number;
  edgesCovered: number;
  corpusSize: number;
  uniqueCrashes: number;
}

export type Reachability = 'confirmed' | 'conditional' | 'unreachable';
export type DisclosureStage =
  | 'internal'
  | 'draft'
  | 'vendor_notified'
  | 'patch_pending'
  | 'verified'
  | 'disclosed';
export type ReviewStatus = 'pending' | 'expert_review' | 'approved';

export interface FindingRecord {
  id: string;
  signature: string;
  title: string;
  category: string;
  runId: string;
  runName: string;
  severity: Severity;
  status: TriageStatus;
  location: string;
  minimizedBytes: number;
  artifactFilename: string;
  discoveredAt: string;
  reproCount: number;
  reportedByWorkers: string[];
  summary: string;
  stackTrace: string[];
  surface: string;
  engine: string;
  reachability: Reachability;
  businessImpact: 'critical' | 'high' | 'medium' | 'low';
  exposure: 'internet' | 'internal' | 'isolated';
  riskScore: number;
  evidencePath: string;
  patchSuggestion: string;
  patchVerified: boolean;
  interimMitigation: string;
  reviewStatus: ReviewStatus;
  disclosureStage: DisclosureStage;
  disclosureDueAt: string;
  encryptedAtRest: boolean;
}

export type WorkerStatus = 'online' | 'syncing' | 'paused' | 'offline';

export interface WorkerNode {
  id: string;
  hostname: string;
  region: string;
  runId: string;
  runName: string;
  status: WorkerStatus;
  authMethod: 'hmac-sha256';
  keyFingerprint: string;
  execPerSec: number;
  localCorpusCount: number;
  pendingNewUnits: number;
  edgesDiscovered: number;
  lastMergedRev: number;
  lastHeartbeatAt: string;
  lastSyncAt: string;
}

export interface CorpusUnit {
  hash: string;
  runId: string;
  runName: string;
  discoveredByWorkerId: string;
  sizeBytes: number;
  newEdges: number;
  mergedRev: number;
  discoveredAt: string;
}

export interface MergeEvent {
  id: string;
  revision: number;
  timestamp: string;
  trigger: 'scheduled' | 'manual';
  participatingWorkers: number;
  submittedUnits: number;
  uniqueAdded: number;
  duplicatesDropped: number;
  totalPoolSize: number;
  durationMs: number;
}

export interface ClusterState {
  coordinatorId: string;
  protocol: string;
  corpusRevision: number;
  mergeIntervalSec: number;
  nextMergeAt: string;
  autoMergeEnabled: boolean;
  totalMergedUnits: number;
  totalDuplicatesDropped: number;
  totalCrashesDeduplicated: number;
  workers: WorkerNode[];
  recentCorpus: CorpusUnit[];
  mergeHistory: MergeEvent[];
}

export interface MonitoredAsset {
  id: string;
  name: string;
  type: 'Source Code' | 'Binary' | 'Dependency' | 'Container' | 'Cloud Config' | 'API' | 'Firmware';
  environment: 'Production' | 'Staging' | 'Lab';
  discovered: 'known' | 'shadow';
  sandboxMode: 'Isolated container' | 'MicroVM' | 'Read-only scan';
  deltaScanEnabled: boolean;
  lastScannedAt: string;
  engines: string[];
  openFindings: number;
}

export interface ThreatAdvisory {
  id: string;
  title: string;
  sector: string;
  targetSurface: string;
  priority: Severity;
  publishedAt: string;
  recommendedAction: string;
  epssScore?: number;
  epssPercentile?: number;
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: 'CI/CD' | 'Ticketing' | 'SIEM';
  enabled: boolean;
  description: string;
  lastEventAt: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  details: string;
}

export interface OperationsState {
  assets: MonitoredAsset[];
  advisories: ThreatAdvisory[];
  integrations: IntegrationItem[];
  auditLog: AuditEntry[];
  encryptionAlgorithm: string;
  leastPrivilegeMode: boolean;
  sandboxIsolationActive: boolean;
}

export interface WorkspaceScanSummary {
  filesScanned: number;
  filesSkippedDelta: number;
  dependenciesChecked: number;
  osvStatus: 'online' | 'offline';
  cisaStatus: 'online' | 'offline';
  epssStatus?: 'online' | 'offline';
  cisaCatalogVersion: string;
  cisaTotalKev: number;
  autoScanEnabled: boolean;
  autoScanIntervalSec: number;
  nextScanAt: string;
  durationMs: number;
  lastScanAt: string;
}

export interface DashboardSnapshot {
  runs: FuzzRun[];
  history: Record<string, TelemetryPoint[]>;
  findings: FindingRecord[];
  cluster: ClusterState;
  operations: OperationsState;
  scanSummary?: WorkspaceScanSummary;
  serverTime: string;
  connectedClients: number;
  sampleFeedActive: boolean;
}

export type WsMessage =
  | { type: 'init'; payload: DashboardSnapshot }
  | { type: 'telemetry:tick'; payload: { run: FuzzRun; point: TelemetryPoint } }
  | { type: 'finding:created'; payload: FindingRecord }
  | { type: 'finding:updated'; payload: FindingRecord }
  | { type: 'run:updated'; payload: FuzzRun }
  | { type: 'cluster:updated'; payload: ClusterState }
  | { type: 'worker:updated'; payload: WorkerNode }
  | { type: 'corpus:merged'; payload: { event: MergeEvent; cluster: ClusterState } }
  | { type: 'operations:updated'; payload: OperationsState }
  | { type: 'scan:summary'; payload: WorkspaceScanSummary }
  | { type: 'feed:status'; payload: { sampleFeedActive: boolean; connectedClients: number } }
  | { type: 'reset'; payload: DashboardSnapshot };
