import { useEffect } from 'react';
import { Download, Lock, ShieldCheck, X } from 'lucide-react';
import type {
  DisclosureStage,
  FindingRecord,
  ReviewStatus,
  Severity,
  TriageStatus,
} from '../types.ts';
import {
  SEVERITY_LABEL,
  SEVERITY_OPTIONS,
  SEVERITY_TEXT_CLASS,
  STATUS_LABEL,
  STATUS_OPTIONS,
  formatBytes,
} from '../utils/formatters.ts';

import type { Locale } from '../i18n.ts';

interface FindingDetailDrawerProps {
  finding: FindingRecord | null;
  locale?: Locale;
  onClose: () => void;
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
}

const DISCLOSURE_OPTIONS: Array<{ value: DisclosureStage; label: string }> = [
  { value: 'internal', label: 'Internal' },
  { value: 'draft', label: 'Draft Advisory' },
  { value: 'vendor_notified', label: 'Vendor Notified' },
  { value: 'patch_pending', label: 'Patch In Progress' },
  { value: 'verified', label: 'Patch Verified' },
  { value: 'disclosed', label: 'Disclosed' },
];

export function FindingDetailDrawer({
  finding,
  locale = 'en',
  onClose,
  onUpdateFinding,
}: FindingDetailDrawerProps) {
  useEffect(() => {
    if (!finding) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finding, onClose]);

  if (!finding) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finding-drawer-title"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-backdrop-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`relative z-10 w-full max-w-xl bg-white dark:bg-[#120608]/96 backdrop-blur-xl border-s border-slate-200 dark:border-red-950/60 h-full flex flex-col shadow-2xl ${
          locale === 'ur' ? 'animate-slide-in-left' : 'animate-slide-in-right'
        }`}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
              <span>{finding.id}</span>
              <span aria-hidden="true">·</span>
              <span>{finding.signature}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-sans font-medium ${SEVERITY_TEXT_CLASS[finding.severity]}`}>
                {SEVERITY_LABEL[finding.severity]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-sans text-slate-700 dark:text-slate-300">
                Risk {finding.riskScore}/100
              </span>
            </div>
            <h2
              id="finding-drawer-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1 leading-snug"
            >
              {finding.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close finding details"
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-sm">
          {/* Triage & Disclosure Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Triage Status
              </span>
              <select
                value={finding.status}
                onChange={(e) => {
                  void onUpdateFinding(finding.id, { status: e.target.value as TriageStatus });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABEL[st]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Severity
              </span>
              <select
                value={finding.severity}
                onChange={(e) => {
                  void onUpdateFinding(finding.id, { severity: e.target.value as Severity });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                {SEVERITY_OPTIONS.map((sev) => (
                  <option key={sev} value={sev}>
                    {SEVERITY_LABEL[sev]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block col-span-2 sm:col-span-1">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block mb-1">
                Disclosure
              </span>
              <select
                value={finding.disclosureStage}
                onChange={(e) => {
                  void onUpdateFinding(finding.id, {
                    disclosureStage: e.target.value as DisclosureStage,
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                {DISCLOSURE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Explainable Metadata List */}
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800 text-xs">
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Surface &amp; Engine</dt>
              <dd className="text-slate-900 dark:text-slate-100 text-end">
                {finding.surface} · {finding.engine}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Reachability &amp; Exposure</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 capitalize">
                {finding.reachability} · {finding.exposure} · {finding.businessImpact} impact
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Source Location</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100">{finding.location}</dd>
            </div>
            <div className="py-2 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Minimized Fixture Size</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                {formatBytes(finding.minimizedBytes)} · {finding.reproCount} hits
              </dd>
            </div>
            <div className="py-2 flex items-start justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400 shrink-0">Reporting Workers</dt>
              <dd className="font-mono text-end text-slate-900 dark:text-slate-100 leading-relaxed">
                {finding.reportedByWorkers.join(', ')}
              </dd>
            </div>
          </dl>

          {/* Evidence & Path to Flaw */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              Evidence Path &amp; Root Cause
            </h3>
            <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 mb-2">
              {finding.evidencePath}
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {finding.summary}
            </p>
          </div>

          {/* Patch Suggestion & Regression Check */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                Recommended Patch
              </h3>
              <button
                type="button"
                onClick={() =>
                  void onUpdateFinding(finding.id, { patchVerified: !finding.patchVerified })
                }
                className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors ${
                  finding.patchVerified
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {finding.patchVerified ? 'Regression tests passed' : 'Mark regression verified'}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {finding.patchSuggestion}
            </p>
          </div>

          {/* Interim Mitigation */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Interim Mitigation (WAF / Firewall)
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {finding.interimMitigation}
            </p>
          </div>

          {/* Sanitized Stack Frames */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Sanitized Stack Frames
            </h3>
            <pre className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed font-mono text-slate-800 dark:text-slate-200 overflow-x-auto">
              {finding.stackTrace.join('\n')}
            </pre>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed flex items-start gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-accent" aria-hidden="true" />
            <span>
              Encrypted at rest using AES-256-GCM. Downloading{' '}
              <code className="font-mono">{finding.artifactFilename}</code> decrypts sanitized,
              non-executable regression metadata on demand and logs an audit entry.
            </span>
          </p>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
          <a
            href={`/api/findings/${encodeURIComponent(finding.id)}/download`}
            download={finding.artifactFilename}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-accent fx-btn-shimmer rounded-md transition-transform active:scale-[0.97] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Fixture JSON
          </a>
        </div>
      </aside>
    </div>
  );
}
