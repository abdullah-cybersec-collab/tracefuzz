import { useState } from 'react';
import { Download, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import type {
  DisclosureStage,
  FindingRecord,
  OperationsState,
  ReviewStatus,
  Severity,
  TriageStatus,
} from '../types.ts';
import { AnimatedNumber } from './AnimatedNumber.tsx';
import { SpotlightCard } from './SpotlightCard.tsx';
import { SEVERITY_LABEL, SEVERITY_TEXT_CLASS, formatRelativeTime } from '../utils/formatters.ts';

interface OperationsViewProps {
  operations: OperationsState | null;
  findings: FindingRecord[];
  onToggleAssetDelta: (assetId: string) => Promise<void>;
  onToggleIntegration: (integrationId: string) => Promise<void>;
  onUpdateFinding: (
    id: string,
    patch: {
      status?: TriageStatus;
      severity?: Severity;
      reviewStatus?: ReviewStatus;
      disclosureStage?: DisclosureStage;
      patchVerified?: boolean;
    }
  ) => Promise<void>;
  onSelectFinding: (finding: FindingRecord) => void;
}

const DISCLOSURE_OPTIONS: Array<{ value: DisclosureStage; label: string }> = [
  { value: 'internal', label: 'Internal' },
  { value: 'draft', label: 'Draft Advisory' },
  { value: 'vendor_notified', label: 'Vendor Notified' },
  { value: 'patch_pending', label: 'Patch In Progress' },
  { value: 'verified', label: 'Patch Verified' },
  { value: 'disclosed', label: 'Disclosed' },
];

export function OperationsView({
  operations,
  findings,
  onToggleAssetDelta,
  onToggleIntegration,
  onUpdateFinding,
  onSelectFinding,
}: OperationsViewProps) {
  const [surfaceFilter, setSurfaceFilter] = useState<'all' | 'shadow'>('all');

  if (!operations) {
    return (
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Loading security operations posture…
      </div>
    );
  }

  const shadowCount = operations.assets.filter((a) => a.discovered === 'shadow').length;
  const deltaCount = operations.assets.filter((a) => a.deltaScanEnabled).length;
  const verifiedPatches = findings.filter((f) => f.patchVerified).length;
  const disclosureItems = findings.filter((f) => f.disclosureStage !== 'internal');
  const expertReviewCount = findings.filter((f) => f.reviewStatus === 'expert_review').length;

  const displayedAssets =
    surfaceFilter === 'shadow'
      ? operations.assets.filter((a) => a.discovered === 'shadow')
      : operations.assets;

  return (
    <div className="space-y-5">
      {/* 4-Column Posture Summary */}
      <section
        aria-label="Security operations summary"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-1"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Monitored Assets
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            <AnimatedNumber value={operations.assets.length} formatter={(v) => String(Math.round(v))} />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {shadowCount} shadow discovered · {deltaCount} delta-scan
          </div>
        </SpotlightCard>

        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-2"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            Findings Encryption
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-slate-900 dark:text-slate-100">
            {operations.encryptionAlgorithm}
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Least privilege · Isolated sandbox active
          </div>
        </SpotlightCard>

        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-3"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            Verified Patches
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            <AnimatedNumber value={verifiedPatches} formatter={(v) => String(Math.round(v))} />
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ms-1">
              / {findings.length}
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {expertReviewCount} in expert review
          </div>
        </SpotlightCard>

        <SpotlightCard
          edgeTrace
          className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-4"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            Coordinated Disclosure
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            <AnimatedNumber value={disclosureItems.length} formatter={(v) => String(Math.round(v))} />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            Active 90-day vendor timelines
          </div>
        </SpotlightCard>
      </section>

      {/* Asset Monitoring & Multi-Engine Coverage Table */}
      <section className="border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg overflow-hidden animate-fade-up animate-delay-2">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Continuous Asset Monitoring &amp; Coverage
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Source code, binaries, dependencies, containers, cloud config, APIs, and firmware ·
              Isolated execution &amp; incremental delta rescanning
            </p>
          </div>
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setSurfaceFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                surfaceFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({operations.assets.length})
            </button>
            <button
              type="button"
              onClick={() => setSurfaceFilter('shadow')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                surfaceFilter === 'shadow'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Shadow ({shadowCount})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 ps-5 pe-3">Asset</th>
                <th className="py-2.5 px-3">Surface</th>
                <th className="py-2.5 px-3">Discovery</th>
                <th className="py-2.5 px-3">Isolation</th>
                <th className="py-2.5 px-3">Active Engines</th>
                <th className="py-2.5 px-3 text-right">Open</th>
                <th className="py-2.5 ps-3 pe-5 text-right">Delta Rescan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {displayedAssets.map((asset) => (
                <tr key={asset.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 ps-5 pe-3">
                    <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {asset.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {asset.environment} · scanned {formatRelativeTime(asset.lastScannedAt)}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {asset.type}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={
                        asset.discovered === 'shadow'
                          ? 'text-amber-600 dark:text-amber-400 font-medium'
                          : 'text-slate-600 dark:text-slate-400'
                      }
                    >
                      {asset.discovered === 'shadow' ? 'Shadow asset' : 'Known'}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {asset.sandboxMode}
                  </td>
                  <td className="py-3 px-3 text-[11px] text-slate-600 dark:text-slate-400">
                    {asset.engines.join(' · ')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {asset.openFindings}
                  </td>
                  <td className="py-3 ps-3 pe-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => void onToggleAssetDelta(asset.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors ${
                        asset.deltaScanEnabled
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {asset.deltaScanEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Threat Intelligence + Coordinated Disclosure */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <section className="xl:col-span-5 border border-slate-200 bg-white theme-surface rounded-lg overflow-hidden animate-fade-up animate-delay-3">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Live Threat Intelligence (OSV.dev · CISA KEV · EPSS)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Project dependency advisories plus latest actively exploited CVEs enriched with live
              FIRST.org 30-day exploitation probability
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[420px] overflow-y-auto">
            {operations.advisories.length === 0 ? (
              <div className="p-5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                No known published advisories matched the current installed dependencies on the last
                OSV.dev query. Run a full scan or paste another package.json in Targets &amp; API to
                check additional manifests.
              </div>
            ) : (
              operations.advisories.map((adv) => (
                <div key={adv.id} className="p-5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {adv.id} · {adv.targetSurface}
                    </span>
                    <span className={`font-medium shrink-0 ${SEVERITY_TEXT_CLASS[adv.priority]}`}>
                      {SEVERITY_LABEL[adv.priority]}
                    </span>
                  </div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{adv.title}</div>
                  {typeof adv.epssScore === 'number' && (
                    <div className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300">
                      EPSS: {(adv.epssScore * 100).toFixed(2)}%
                      {typeof adv.epssPercentile === 'number'
                        ? ` · ${(adv.epssPercentile * 100).toFixed(1)}th percentile`
                        : ''}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {adv.recommendedAction}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="xl:col-span-7 border border-slate-200 bg-white theme-surface rounded-lg overflow-hidden animate-fade-up animate-delay-3">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Coordinated Disclosure &amp; Expert Review Queue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Track vendor notification stages and request specialist triage review
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2 ps-5 pe-3">Finding</th>
                  <th className="py-2 px-3 text-right">Risk</th>
                  <th className="py-2 px-3">Expert Review</th>
                  <th className="py-2 ps-3 pe-5">Disclosure Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {findings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 px-5 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      No open findings discovered yet. Run a real workspace scan or scan a custom
                      code snippet in Targets &amp; API.
                    </td>
                  </tr>
                ) : (
                  findings.slice(0, 6).map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => onSelectFinding(f)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="py-3 ps-5 pe-3 max-w-[230px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {f.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {f.id} · {f.reachability}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {f.riskScore}
                    </td>
                    <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateFinding(f.id, {
                            reviewStatus:
                              f.reviewStatus === 'expert_review' ? 'approved' : 'expert_review',
                          })
                        }
                        className="text-[11px] font-medium text-accent hover:underline whitespace-nowrap"
                      >
                        {f.reviewStatus === 'expert_review'
                          ? 'In review'
                          : f.reviewStatus === 'approved'
                            ? 'Approved'
                            : 'Request review'}
                      </button>
                    </td>
                    <td className="py-3 ps-3 pe-5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={f.disclosureStage}
                        onChange={(e) =>
                          void onUpdateFinding(f.id, {
                            disclosureStage: e.target.value as DisclosureStage,
                          })
                        }
                        aria-label={`Disclosure stage for ${f.id}`}
                        className="text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-800 dark:text-slate-200"
                      >
                        {DISCLOSURE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* CI/CD, Ticketing & SIEM Integrations */}
      <section className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-4">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            CI/CD, Ticketing &amp; SIEM Integrations
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Toggle pipeline gates, issue tracking sync, and audit log forwarding connectors
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {operations.integrations.map((item) => (
            <div
              key={item.id}
              className="border border-slate-200 dark:border-red-950/50 bg-slate-50/40 dark:bg-black/25 hover:border-accent transition-all duration-200 rounded-md p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.name}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {item.category}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 dark:text-slate-400 font-mono">
                  {formatRelativeTime(item.lastEventAt)}
                </span>
                <button
                  type="button"
                  onClick={() => void onToggleIntegration(item.id)}
                  className={`px-2.5 py-1 rounded border font-medium transition-colors ${
                    item.enabled
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.enabled ? 'Connected' : 'Paused'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Compliance & Audit History */}
      <section className="border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg overflow-hidden animate-fade-up animate-delay-5">
        <div className="p-5 border-b border-slate-200 dark:border-red-950/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Compliance &amp; Audit History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Immutable record of triage changes, decrypted downloads, disclosures, and connector
              events · OWASP ASVS, NIST SSDF, SOC 2
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/api/export/sbom"
              download="tracefuzz-sbom-cyclonedx.json"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 rounded-md hover:bg-slate-50 dark:hover:bg-accent-soft hover:border-accent transition-all whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CycloneDX SBOM
            </a>
            <a
              href="/api/export/sarif"
              download="tracefuzz-results.sarif.json"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 rounded-md hover:bg-slate-50 dark:hover:bg-accent-soft hover:border-accent transition-all whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              SARIF 2.1.0
            </a>
            <a
              href="/api/compliance/export"
              download="tracefuzz-compliance-audit.json"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-accent fx-btn-shimmer rounded-md transition-transform active:scale-[0.97] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export Audit JSON
            </a>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2 ps-5 pe-3">Event</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Target</th>
                <th className="py-2 px-3">Details</th>
                <th className="py-2 ps-3 pe-5 text-right">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {operations.auditLog.slice(0, 20).map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2.5 ps-5 pe-3 font-mono text-[11px] text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {entry.actor}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {entry.target}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{entry.details}</td>
                  <td className="py-2.5 ps-3 pe-5 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatRelativeTime(entry.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
