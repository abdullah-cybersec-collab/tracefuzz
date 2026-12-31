import type { Severity, TriageStatus } from '../types.ts';

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}k`;
  return formatNumber(value);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTime(iso: string): string {
  const parsedMs = new Date(iso).getTime();
  if (!Number.isFinite(parsedMs)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - parsedMs) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(parsedMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const SEVERITY_TEXT_CLASS: Record<Severity, string> = {
  critical: 'text-red-700 dark:text-red-400',
  high: 'text-amber-700 dark:text-amber-400',
  medium: 'text-blue-700 dark:text-blue-400',
  low: 'text-slate-600 dark:text-slate-400',
};

export const STATUS_LABEL: Record<TriageStatus, string> = {
  new: 'New',
  triaging: 'Triaging',
  confirmed: 'Confirmed',
  resolved: 'Resolved',
  duplicate: 'Duplicate',
};

export const STATUS_OPTIONS: TriageStatus[] = [
  'new',
  'triaging',
  'confirmed',
  'resolved',
  'duplicate',
];

export const SEVERITY_OPTIONS: Severity[] = ['critical', 'high', 'medium', 'low'];

export function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
