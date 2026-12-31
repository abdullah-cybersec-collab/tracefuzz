import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import type { FindingRecord, Severity, TriageStatus } from '../types.ts';
import {
  SEVERITY_LABEL,
  SEVERITY_ORDER,
  SEVERITY_TEXT_CLASS,
  STATUS_LABEL,
  STATUS_OPTIONS,
  escapeCsvCell,
  formatBytes,
  formatRelativeTime,
} from '../utils/formatters.ts';

interface FindingsTableProps {
  findings: FindingRecord[];
  onSelectFinding: (finding: FindingRecord) => void;
  onUpdateFinding: (id: string, patch: { status?: TriageStatus; severity?: Severity }) => Promise<void>;
  compact?: boolean;
  onViewAll?: () => void;
}

type SortKey = 'discoveredAt' | 'severity' | 'minimizedBytes' | 'reproCount';

export function FindingsTable({
  findings,
  onSelectFinding,
  onUpdateFinding,
  compact = false,
  onViewAll,
}: FindingsTableProps) {
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('discoveredAt');
  const [sortAsc, setSortAsc] = useState(false);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'severity');
    }
  };

  const filteredFindings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = findings.filter((item) => {
      if (severityFilter !== 'all' && item.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const haystack = `${item.id} ${item.title} ${item.category} ${item.location} ${item.runName} ${item.signature}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'severity':
          cmp = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
          break;
        case 'minimizedBytes':
          cmp = a.minimizedBytes - b.minimizedBytes;
          break;
        case 'reproCount':
          cmp = a.reproCount - b.reproCount;
          break;
        case 'discoveredAt':
        default:
          cmp = a.discoveredAt.localeCompare(b.discoveredAt);
          break;
      }
      return sortAsc ? cmp : -cmp;
    });

    return compact ? list.slice(0, 6) : list;
  }, [findings, query, severityFilter, statusFilter, sortKey, sortAsc, compact]);

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Signature',
      'Title',
      'Category',
      'Target',
      'Severity',
      'Status',
      'Location',
      'Fixture Bytes',
      'Repro Count',
      'Discovered At',
    ];
    const rows = filteredFindings.map((f) =>
      [
        f.id,
        f.signature,
        f.title,
        f.category,
        f.runName,
        SEVERITY_LABEL[f.severity],
        STATUS_LABEL[f.status],
        f.location,
        f.minimizedBytes,
        f.reproCount,
        f.discoveredAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tracefuzz-triaged-findings.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="border border-slate-200 bg-white theme-surface fx-edge-trace rounded-lg overflow-hidden">
      <div className="p-5 border-b border-slate-200 dark:border-red-950/40 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {compact ? 'Recent Triaged Findings' : 'Triaged Findings'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {filteredFindings.length} of {findings.length} deduplicated records · Minimized
              regression fixture metadata ready for download
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href="/api/export/sarif"
              download="tracefuzz-results.sarif.json"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 rounded-md hover:bg-slate-50 dark:hover:bg-accent-soft hover:border-accent transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              SARIF 2.1.0
            </a>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 rounded-md hover:bg-slate-50 dark:hover:bg-accent-soft hover:border-accent transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
            {compact && onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent-soft rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)]"
              >
                View all
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, location, signature…"
              aria-label="Search triaged findings"
              className="w-full ps-8 pe-3 py-1.5 text-xs bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-red-950/55 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-glow)] focus:border-accent"
            />
          </div>

          <div
            className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-black/40 border border-transparent dark:border-red-950/40 rounded-md overflow-x-auto"
            role="group"
            aria-label="Filter by severity"
          >
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] ${
                  severityFilter === sev
                    ? 'bg-white dark:bg-accent-soft text-slate-900 dark:text-accent shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sev === 'all' ? 'All severities' : SEVERITY_LABEL[sev]}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by triage status"
            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-red-950/55 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[var(--accent-glow)] focus:border-accent"
          >
            <option value="all">All statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {STATUS_LABEL[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* High-density table */}
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <th className="py-2.5 ps-5 pe-3">Finding</th>
              <th className="py-2.5 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort('severity')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  Severity
                  <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                </button>
              </th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Location</th>
              <th className="py-2.5 px-3 text-end">
                <button
                  type="button"
                  onClick={() => toggleSort('minimizedBytes')}
                  className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  Input Size
                  <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                </button>
              </th>
              <th className="py-2.5 px-3 text-end">
                <button
                  type="button"
                  onClick={() => toggleSort('discoveredAt')}
                  className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
                >
                  Seen
                  <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                </button>
              </th>
              <th className="py-2.5 ps-3 pe-5 text-end">Minimized Fixture</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
            {filteredFindings.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 px-5 text-center text-slate-500 dark:text-slate-400">
                  No findings match the current filters. Adjust your search or clear severity
                  filters to inspect all triaged records.
                </td>
              </tr>
            ) : (
              filteredFindings.map((item, idx) => (
                <tr
                  key={item.id}
                  onClick={() => onSelectFinding(item)}
                  style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                  className="animate-row-in hover:bg-slate-50 dark:hover:bg-red-950/25 transition-colors cursor-pointer group"
                >
                  <td className="py-3 ps-5 pe-3 max-w-[320px]">
                    <div className="font-medium text-slate-900 dark:text-slate-100 truncate group-hover:text-accent transition-colors">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono truncate">
                      <span>{item.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.runName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans">
                        {item.reportedByWorkers.length} worker
                        {item.reportedByWorkers.length === 1 ? '' : 's'} · {item.reproCount} hits
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className={`font-medium ${SEVERITY_TEXT_CLASS[item.severity]}`}>
                      {SEVERITY_LABEL[item.severity]}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Risk {item.riskScore} · {item.reachability}
                    </div>
                  </td>

                  <td
                    className="py-3 px-3 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      value={item.status}
                      aria-label={`Update status for ${item.id}`}
                      onChange={(e) => {
                        void onUpdateFinding(item.id, { status: e.target.value as TriageStatus });
                      }}
                      className="text-xs bg-transparent border border-slate-200 dark:border-red-950/60 rounded px-2 py-1 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-accent focus:outline-none focus:ring-2 focus:ring-[var(--accent-glow)]"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st} className="bg-white dark:bg-slate-900">
                          {STATUS_LABEL[st]}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {item.location}
                  </td>

                  <td className="py-3 px-3 text-end font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    {formatBytes(item.minimizedBytes)}
                  </td>

                  <td className="py-3 px-3 text-end font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                    {formatRelativeTime(item.discoveredAt)}
                  </td>

                  <td
                    className="py-3 ps-3 pe-5 text-end whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <a
                      href={`/api/findings/${encodeURIComponent(item.id)}/download`}
                      download={item.artifactFilename}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download JSON
                    </a>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
