import { useState, type FormEvent } from 'react';
import { Pause, Play, RotateCcw, ScanSearch, Send } from 'lucide-react';
import type { FuzzRun } from '../types.ts';
import { formatCompact, formatNumber } from '../utils/formatters.ts';

interface TargetsAndApiViewProps {
  runs: FuzzRun[];
  onControlRun: (runId: string, action: 'pause' | 'resume') => Promise<void>;
  onResetSession: () => Promise<void>;
  onPushTelemetry: (payload: {
    runId: string;
    execPerSec: number;
    coveragePct: number;
    corpusSize: number;
    uniqueCrashes: number;
  }) => Promise<void>;
  onRunWorkspaceScan: (full?: boolean) => Promise<{
    filesScanned: number;
    filesSkippedDelta: number;
    dependenciesChecked: number;
    osvStatus: 'online' | 'offline';
    newFindings: number;
    advisoriesCount: number;
    durationMs: number;
  }>;
  onScanCustomInput: (payload: {
    mode: 'code' | 'manifest';
    filename: string;
    content: string;
  }) => Promise<{
    totalMatches?: number;
    newFindings?: number;
    duplicates?: number;
    osvStatus?: 'online' | 'offline';
    advisoriesAdded?: number;
  }>;
}

export function TargetsAndApiView({
  runs,
  onControlRun,
  onResetSession,
  onPushTelemetry,
  onRunWorkspaceScan,
  onScanCustomInput,
}: TargetsAndApiViewProps) {
  const [selectedRunId, setSelectedRunId] = useState<string>(runs[0]?.id ?? 'run-json-strict');
  const [execInput, setExecInput] = useState('15400');
  const [covInput, setCovInput] = useState('76.5');
  const [corpusInput, setCorpusInput] = useState('1320');
  const [submitState, setSubmitState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);

  const [customMode, setCustomMode] = useState<'code' | 'manifest'>('code');
  const [customName, setCustomName] = useState('snippet.ts');
  const [customContent, setCustomContent] = useState('');
  const [customStatus, setCustomStatus] = useState<string | null>(null);
  const [customBusy, setCustomBusy] = useState(false);

  const handleWorkspaceScan = async (full: boolean) => {
    setScanning(true);
    setScanNotice(null);
    try {
      const s = await onRunWorkspaceScan(full);
      setScanNotice(
        `Scanned ${s.filesScanned} real files (${s.filesSkippedDelta} skipped via SHA-256 delta), checked ${s.dependenciesChecked} npm packages via OSV.dev (${s.osvStatus}), ${s.newFindings} new findings, ${s.advisoriesCount} live advisories (${s.durationMs}ms).`
      );
    } catch (err) {
      setScanNotice(err instanceof Error ? err.message : 'Workspace scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleCustomScan = async (e: FormEvent) => {
    e.preventDefault();
    if (!customContent.trim()) return;
    setCustomBusy(true);
    setCustomStatus(null);
    try {
      const res = await onScanCustomInput({
        mode: customMode,
        filename: customName.trim() || (customMode === 'manifest' ? 'package.json' : 'snippet.ts'),
        content: customContent,
      });
      setCustomStatus(
        `Matched ${res.totalMatches ?? 0} issues (${res.newFindings ?? 0} new, ${res.duplicates ?? 0} deduplicated)${
          res.osvStatus ? ` · OSV.dev ${res.osvStatus} (${res.advisoriesAdded ?? 0} advisories)` : ''
        }.`
      );
    } catch (err) {
      setCustomStatus(err instanceof Error ? err.message : 'Scan failed.');
    } finally {
      setCustomBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const target = runs.find((r) => r.id === selectedRunId);
    if (!target) return;

    setSubmitState('sending');
    try {
      await onPushTelemetry({
        runId: selectedRunId,
        execPerSec: Math.max(0, Number(execInput) || target.execPerSec),
        coveragePct: Math.min(100, Math.max(0, Number(covInput) || target.coveragePct)),
        corpusSize: Math.max(0, Number(corpusInput) || target.corpusSize),
        uniqueCrashes: target.uniqueCrashes,
      });
      setSubmitState('sent');
      window.setTimeout(() => setSubmitState('idle'), 2000);
    } catch {
      setSubmitState('error');
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const curlSnippet = `curl -X POST ${origin}/api/telemetry \\
  -H "Content-Type: application/json" \\
  -d '{
    "runId": "${selectedRunId}",
    "execPerSec": ${Number(execInput) || 15400},
    "coveragePct": ${Number(covInput) || 76.5},
    "corpusSize": ${Number(corpusInput) || 1320},
    "uniqueCrashes": ${runs.find((r) => r.id === selectedRunId)?.uniqueCrashes ?? 0}
  }'`;

  return (
    <div className="space-y-6">
      {/* Real Scanner Controls */}
      <section className="border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg p-5 animate-fade-up animate-delay-1 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Real Workspace &amp; Live OSV.dev Scanner
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Scans real project files, configs, Express headers, and live npm advisories via
              api.osv.dev (no dummy data)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={scanning}
              onClick={() => void handleWorkspaceScan(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 rounded-md hover:bg-slate-50 dark:hover:bg-accent-soft transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
              {scanning ? 'Scanning…' : 'Delta Scan'}
            </button>
            <button
              type="button"
              disabled={scanning}
              onClick={() => void handleWorkspaceScan(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-accent fx-btn-shimmer rounded-md transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
              {scanning ? 'Scanning…' : 'Full Real Scan'}
            </button>
          </div>
        </div>

        {scanNotice && (
          <div className="text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-black/35 border border-slate-200 dark:border-red-950/50 rounded-md px-3.5 py-2.5">
            {scanNotice}
          </div>
        )}

        {/* Scan Custom Code or Manifest */}
        <form onSubmit={handleCustomScan} className="pt-3 border-t border-slate-100 dark:border-red-950/40 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-black/40 rounded-md">
              <button
                type="button"
                onClick={() => {
                  setCustomMode('code');
                  setCustomName('snippet.ts');
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  customMode === 'code'
                    ? 'bg-white dark:bg-accent-soft text-slate-900 dark:text-accent'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Source Code (SAST)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomMode('manifest');
                  setCustomName('package.json');
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  customMode === 'manifest'
                    ? 'bg-white dark:bg-accent-soft text-slate-900 dark:text-accent'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                package.json (OSV.dev)
              </button>
            </div>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              aria-label="Custom scan filename"
              className="px-2.5 py-1 bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-red-950/55 rounded font-mono text-slate-900 dark:text-slate-100 w-44"
            />
          </div>

          <textarea
            rows={4}
            value={customContent}
            onChange={(e) => setCustomContent(e.target.value)}
            placeholder={
              customMode === 'manifest'
                ? 'Paste a real package.json JSON object to check dependencies live against api.osv.dev…'
                : 'Paste real TypeScript, JavaScript, HTML, or config code to run static security checks…'
            }
            className="w-full p-3 bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-red-950/55 rounded-md font-mono text-[11px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-glow)]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={customBusy || !customContent.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-accent fx-btn-shimmer disabled:opacity-50 rounded-md transition-transform active:scale-[0.97]"
            >
              <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
              {customBusy ? 'Analyzing…' : 'Scan Submitted Input'}
            </button>
            {customStatus && (
              <span className="text-xs text-slate-700 dark:text-slate-300">{customStatus}</span>
            )}
          </div>
        </form>
      </section>

      {/* Targets Table */}
      <section className="border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg overflow-hidden animate-fade-up animate-delay-2">
        <div className="p-5 border-b border-slate-200 dark:border-red-950/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Active In-Process Parser Fuzz Targets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Real mutational harnesses measuring actual execution rate and unique code-branch
              signatures
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onResetSession()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 rounded-md hover:bg-slate-50 dark:hover:bg-accent-soft transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Clear &amp; Re-scan
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pl-5 pr-3">Target Harness</th>
                <th className="py-2.5 px-3">State</th>
                <th className="py-2.5 px-3 text-right">Exec/s</th>
                <th className="py-2.5 px-3 text-right">Total Execs</th>
                <th className="py-2.5 px-3 text-right">Coverage</th>
                <th className="py-2.5 px-3 text-right">Corpus</th>
                <th className="py-2.5 px-3 text-right">Findings</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50 dark:hover:bg-red-950/20">
                  <td className="py-3 pl-5 pr-3">
                    <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {run.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {run.engine} · {run.language} · {run.id}
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={
                        run.status === 'running'
                          ? 'text-teal-700 dark:text-teal-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {run.status === 'running' ? 'Running' : 'Paused'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNumber(run.execPerSec)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatCompact(run.totalExecs)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {run.coveragePct.toFixed(2)}%
                    <span className="text-slate-400 text-[11px] ml-1">
                      ({formatNumber(run.edgesCovered)}/{formatNumber(run.edgesTotal)})
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatNumber(run.corpusSize)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNumber(run.uniqueCrashes)}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        void onControlRun(run.id, run.status === 'running' ? 'pause' : 'resume')
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      {run.status === 'running' ? (
                        <>
                          <Pause className="w-3 h-3" aria-hidden="true" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" aria-hidden="true" />
                          Resume
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Telemetry Ingest Endpoint & Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-5 border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Push External Telemetry
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Send real metrics from AFL++, LibFuzzer, or CI jobs to{' '}
            <span className="font-mono">POST /api/telemetry</span>.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <label className="block">
              <span className="text-slate-600 dark:text-slate-400 block mb-1">Target Run</span>
              <select
                value={selectedRunId}
                onChange={(e) => setSelectedRunId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 font-mono"
              >
                {runs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.id})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block">
                <span className="text-slate-600 dark:text-slate-400 block mb-1">Exec/s</span>
                <input
                  type="number"
                  min={0}
                  max={5000000}
                  value={execInput}
                  onChange={(e) => setExecInput(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-slate-600 dark:text-slate-400 block mb-1">Coverage %</span>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={covInput}
                  onChange={(e) => setCovInput(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-slate-600 dark:text-slate-400 block mb-1">Corpus</span>
                <input
                  type="number"
                  min={0}
                  max={50000000}
                  value={corpusInput}
                  onChange={(e) => setCorpusInput(e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100 font-mono tabular-nums"
                />
              </label>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="submit"
                disabled={submitState === 'sending'}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-accent fx-btn-shimmer disabled:opacity-60 rounded-md transition-transform active:scale-[0.97] whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                {submitState === 'sending' ? 'Sending…' : 'Send Sample'}
              </button>
              {submitState === 'sent' && (
                <span className="text-teal-700 dark:text-teal-400 font-medium">
                  Broadcasted to connected clients
                </span>
              )}
              {submitState === 'error' && (
                <span className="text-red-700 dark:text-red-400 font-medium">
                  Failed to ingest sample
                </span>
              )}
            </div>
          </form>
        </section>

        <section className="lg:col-span-7 border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Real Scanner &amp; Ingest API Endpoints
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
            Connect any external runner or CI job via REST + WebSockets.
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs mb-4">
            <div>
              <dt className="font-mono text-slate-900 dark:text-slate-100">POST /api/scan/workspace</dt>
              <dd className="text-slate-500 dark:text-slate-400">Run real workspace + OSV.dev scan</dd>
            </div>
            <div>
              <dt className="font-mono text-slate-900 dark:text-slate-100">POST /api/scan/custom</dt>
              <dd className="text-slate-500 dark:text-slate-400">Scan submitted code or package.json</dd>
            </div>
            <div>
              <dt className="font-mono text-slate-900 dark:text-slate-100">POST /api/telemetry</dt>
              <dd className="text-slate-500 dark:text-slate-400">Ingest live runner metrics</dd>
            </div>
            <div>
              <dt className="font-mono text-slate-900 dark:text-slate-100">POST /api/cluster/fuzz-batch</dt>
              <dd className="text-slate-500 dark:text-slate-400">Execute live parser fuzz burst</dd>
            </div>
          </dl>

          <pre className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-800 dark:text-slate-200 overflow-x-auto leading-relaxed">
            {curlSnippet}
          </pre>
        </section>
      </div>
    </div>
  );
}
