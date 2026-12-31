import { useEffect, useState, type FormEvent } from 'react';
import {
  GitMerge,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ClusterState, FuzzRun } from '../types.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { SpotlightCard } from './SpotlightCard.tsx';
import {
  formatBytes,
  formatNumber,
  formatRelativeTime,
} from '../utils/formatters.ts';

interface ClusterViewProps {
  cluster: ClusterState | null;
  runs: FuzzRun[];
  onTriggerMerge: () => Promise<void>;
  onUpdateClusterConfig: (patch: {
    autoMergeEnabled?: boolean;
    mergeIntervalSec?: number;
  }) => Promise<void>;
  onRegisterWorker: (payload: {
    id: string;
    region: string;
    runId: string;
  }) => Promise<void>;
  onControlWorker: (
    workerId: string,
    action: 'pause' | 'resume' | 'remove'
  ) => Promise<void>;
  onRunFuzzBatch: () => Promise<{
    ok: boolean;
    burst: { totalExecutions: number; newCorpusCount: number; newFindingsCount: number };
  }>;
}

const REGIONS = ['us-east-1', 'us-west-2', 'eu-central-1', 'ap-southeast-1', 'us-central1'];
const INTERVAL_OPTIONS = [10, 30, 60, 120];

export function ClusterView({
  cluster,
  runs,
  onTriggerMerge,
  onUpdateClusterConfig,
  onRegisterWorker,
  onControlWorker,
  onRunFuzzBatch,
}: ClusterViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [merging, setMerging] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [workerIdInput, setWorkerIdInput] = useState('');
  const [workerRegion, setWorkerRegion] = useState(REGIONS[0]);
  const [workerRunId, setWorkerRunId] = useState(runs[0]?.id ?? 'run-json-parser');
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [dedupNotice, setDedupNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!cluster) {
    return (
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Connecting to master coordinator state…
      </div>
    );
  }

  const onlineWorkers = cluster.workers.filter((w) => w.status === 'online');
  const totalWorkerExec = onlineWorkers.reduce((sum, w) => sum + w.execPerSec, 0);
  const totalPendingUnits = cluster.workers.reduce((sum, w) => sum + w.pendingNewUnits, 0);
  const nextMergeSec = Math.max(
    0,
    Math.ceil((new Date(cluster.nextMergeAt).getTime() - nowMs) / 1000)
  );

  const handleMerge = async () => {
    setMerging(true);
    try {
      await onTriggerMerge();
    } finally {
      setMerging(false);
    }
  };

  const handleAddWorker = async (e: FormEvent) => {
    e.preventDefault();
    setRegisterError(null);
    const cleaned = workerIdInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    try {
      await onRegisterWorker({
        id: cleaned || `worker-${Math.floor(10 + Math.random() * 89)}`,
        region: workerRegion,
        runId: workerRunId,
      });
      setWorkerIdInput('');
      setShowAddForm(false);
    } catch (err) {
      setRegisterError(err instanceof Error ? err.message : 'Unable to register worker');
    }
  };

  const handleDedupTest = async () => {
    try {
      const result = await onRunFuzzBatch();
      setDedupNotice(
        `Executed ${formatNumber(result.burst.totalExecutions)} real mutated inputs · +${result.burst.newCorpusCount} unique SHA-256 corpus units · +${result.burst.newFindingsCount} findings`
      );
      window.setTimeout(() => setDedupNotice(null), 6000);
    } catch {
      setDedupNotice('Failed to execute live fuzz burst');
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const hmacSnippet = `# Sign external worker payloads with HMAC-SHA256 using CLUSTER_SHARED_SECRET
TS=$(date +%s000)
BODY='{"execPerSec":8200,"localCorpusCount":1250,"pendingNewUnits":4}'
SIG="sha256=$(printf '%s.POST./api/cluster/worker/heartbeat.%s' "$TS" "$BODY" \\
  | openssl dgst -sha256 -hmac "$CLUSTER_SHARED_SECRET" | awk '{print $2}')"

curl -X POST ${origin}/api/cluster/worker/heartbeat \\
  -H "Content-Type: application/json" \\
  -H "X-TraceFuzz-Worker: worker-us-east-01" \\
  -H "X-TraceFuzz-Timestamp: $TS" \\
  -H "X-TraceFuzz-Signature: $SIG" \\
  -d "$BODY"`;

  return (
    <div className="space-y-5">
      {/* 4-Column Coordinator Summary Strip */}
      <section
        aria-label="Cluster coordination metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-1"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Master Corpus Revision
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            rev #<AnimatedNumber value={cluster.corpusRevision} formatter={(v) => String(Math.round(v))} />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {formatNumber(cluster.totalMergedUnits)} units · {totalPendingUnits} pending
          </div>
        </SpotlightCard>

        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-2"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Worker Fleet
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            {onlineWorkers.length}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400 ml-1">
              / {cluster.workers.length} online
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {formatNumber(totalWorkerExec)} combined exec/s
          </div>
        </SpotlightCard>

        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-3"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Deduplication Savings
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            <AnimatedNumber value={cluster.totalDuplicatesDropped} formatter={(v) => formatNumber(Math.round(v))} />
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">
              inputs
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {formatNumber(cluster.totalCrashesDeduplicated)} duplicate crashes merged
          </div>
        </SpotlightCard>

        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Next Corpus Merge
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
            {cluster.autoMergeEnabled ? `${nextMergeSec}s` : 'Manual'}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {cluster.protocol} · {cluster.coordinatorId}
          </div>
        </SpotlightCard>
      </section>

      {/* Coordinator Action Bar */}
      <section className="border border-slate-200 bg-white theme-surface rounded-lg p-4 flex flex-col gap-3 animate-fade-up animate-delay-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={cluster.autoMergeEnabled}
                onChange={(e) =>
                  void onUpdateClusterConfig({ autoMergeEnabled: e.target.checked })
                }
                className="rounded border-slate-300 dark:border-slate-600 accent-[var(--accent)]"
              />
              Auto-merge schedule
            </label>

            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
              {INTERVAL_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => void onUpdateClusterConfig({ mergeIntervalSec: sec })}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    cluster.mergeIntervalSec === sec
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDedupTest()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Run Real Fuzz Burst
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Register Worker
            </button>
            <button
              type="button"
              disabled={merging}
              onClick={() => void handleMerge()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-accent fx-btn-shimmer disabled:opacity-60 rounded-md transition-transform active:scale-[0.97] whitespace-nowrap shrink-0"
            >
              <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
              {merging ? 'Merging…' : 'Merge Corpus Now'}
            </button>
          </div>
        </div>

        {dedupNotice && (
          <div className="text-xs text-teal-700 dark:text-teal-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            {dedupNotice}
          </div>
        )}

        {showAddForm && (
          <form
            onSubmit={handleAddWorker}
            className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs"
          >
            <label className="block">
              <span className="text-slate-600 dark:text-slate-400 block mb-1">Worker ID</span>
              <input
                type="text"
                value={workerIdInput}
                onChange={(e) => setWorkerIdInput(e.target.value)}
                placeholder="worker-eu-west-04"
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-slate-600 dark:text-slate-400 block mb-1">Region</span>
              <select
                value={workerRegion}
                onChange={(e) => setWorkerRegion(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 font-mono"
              >
                {REGIONS.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-slate-600 dark:text-slate-400 block mb-1">Assigned Target</span>
              <select
                value={workerRunId}
                onChange={(e) => setWorkerRunId(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 font-mono"
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-accent rounded-md transition-colors whitespace-nowrap"
              >
                Add Node
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
              >
                Cancel
              </button>
            </div>
            {registerError && (
              <p className="sm:col-span-4 text-red-700 dark:text-red-400">{registerError}</p>
            )}
          </form>
        )}
      </section>

      {/* Worker Fleet Table */}
      <section className="border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg overflow-hidden animate-fade-up animate-delay-3">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Synchronized Worker Nodes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Each worker signs heartbeats, corpus deltas, and crash reports with HMAC-SHA256
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-5 pr-3">Worker Node</th>
                <th className="py-2.5 px-3">Target</th>
                <th className="py-2.5 px-3">Auth Fingerprint</th>
                <th className="py-2.5 px-3">State</th>
                <th className="py-2.5 px-3 text-right">Exec/s</th>
                <th className="py-2.5 px-3 text-right">Local / Pending</th>
                <th className="py-2.5 px-3 text-right">Synced Rev</th>
                <th className="py-2.5 px-3 text-right">Heartbeat</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {cluster.workers.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pl-5 pr-3">
                    <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {w.id}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {w.region} · {w.hostname}
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {w.runName}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {w.keyFingerprint}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={
                        w.status === 'online'
                          ? 'text-teal-700 dark:text-teal-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {w.status === 'online' ? 'Online' : w.status === 'paused' ? 'Paused' : w.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNumber(w.execPerSec)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {formatNumber(w.localCorpusCount)}
                    <span className="text-slate-400 mx-1">/</span>
                    <span
                      className={
                        w.pendingNewUnits > 0
                          ? 'text-accent font-medium'
                          : 'text-slate-400'
                      }
                    >
                      +{w.pendingNewUnits}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    #{w.lastMergedRev}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatRelativeTime(w.lastHeartbeatAt)}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void onControlWorker(w.id, w.status === 'online' ? 'pause' : 'resume')
                        }
                        aria-label={w.status === 'online' ? `Pause ${w.id}` : `Resume ${w.id}`}
                        className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded transition-colors"
                      >
                        {w.status === 'online' ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void onControlWorker(w.id, 'remove')}
                        aria-label={`Remove ${w.id}`}
                        className="p-1.5 text-slate-500 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-slate-200 dark:border-slate-700 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Merge History + Recent Corpus Units + Secure Sync Reference */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-6 border border-slate-200 bg-white theme-surface rounded-lg overflow-hidden animate-fade-up animate-delay-4">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-red-950/40">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Corpus Merge History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Deduplicated synchronization cycles pushed back to all online workers
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[460px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2 pl-5 pr-3">Revision</th>
                  <th className="py-2 px-3">Trigger</th>
                  <th className="py-2 px-3 text-right">Unique</th>
                  <th className="py-2 px-3 text-right">Dropped</th>
                  <th className="py-2 px-3 text-right">Duration</th>
                  <th className="py-2 pl-3 pr-5 text-right">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs font-mono tabular-nums">
                {cluster.mergeHistory.slice(0, 8).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                      #{ev.revision}
                    </td>
                    <td className="py-2.5 px-3 font-sans text-slate-600 dark:text-slate-300 capitalize">
                      {ev.trigger}
                    </td>
                    <td className="py-2.5 px-3 text-right text-teal-700 dark:text-teal-400">
                      +{ev.uniqueAdded}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500 dark:text-slate-400">
                      {ev.duplicatesDropped}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300">
                      {ev.durationMs}ms
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right text-[11px] text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(ev.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-6 border border-slate-200 bg-white theme-surface rounded-lg overflow-hidden animate-fade-up animate-delay-4">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recently Synchronized Corpus Units
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Content-addressed SHA-256 test case identifiers merged across workers
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[290px] overflow-y-auto text-xs">
            {cluster.recentCorpus.slice(0, 12).map((unit) => (
              <div
                key={unit.hash}
                className="px-5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-mono text-slate-900 dark:text-slate-100 truncate">
                    {unit.hash.slice(0, 16)}…
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                    {unit.discoveredByWorkerId} · {unit.runName}
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                  <div>
                    +{unit.newEdges} edges · {formatBytes(unit.sizeBytes)}
                  </div>
                  <div className="text-slate-400">rev #{unit.mergedRev}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Secure Worker Protocol Reference */}
      <section className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-5">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Secure Worker Communication Protocol
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              External worker endpoints require HMAC-SHA256 signatures verified with timing-safe
              comparison and a 5-minute replay window using server-side{' '}
              <code className="font-mono">CLUSTER_SHARED_SECRET</code>.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            /api/cluster/worker/&#123;heartbeat, corpus/push, corpus/delta, crash&#125;
          </div>
        </div>
        <pre className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
          {hmacSnippet}
        </pre>
      </section>
    </div>
  );
}
