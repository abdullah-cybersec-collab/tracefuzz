import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Bug,
  Download,
  Keyboard,
  Languages,
  Layers,
  Moon,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { FindingRecord } from '../types.ts';

export type PaletteViewId =
  | 'overview'
  | 'findings'
  | 'cluster'
  | 'operations'
  | 'targets'
  | 'creator';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  findings: FindingRecord[];
  isDark: boolean;
  onNavigate: (view: PaletteViewId) => void;
  onSelectFinding: (id: string) => void;
  onRunScan: () => void;
  onToggleDark: () => void;
  onToggleLocale: () => void;
  onOpenAi: () => void;
  onReadPage: () => void;
  onOpenShortcuts: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: typeof Activity;
  shortcut?: string;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  findings,
  isDark,
  onNavigate,
  onSelectFinding,
  onRunScan,
  onToggleDark,
  onToggleLocale,
  onOpenAi,
  onReadPage,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      { id: 'nav-overview', group: 'Navigate', label: 'Overview', sublabel: 'Live telemetry & KPIs', icon: Activity, shortcut: '1', action: () => onNavigate('overview') },
      { id: 'nav-findings', group: 'Navigate', label: 'Triaged Findings', sublabel: `${findings.length} real records`, icon: Bug, shortcut: '2', action: () => onNavigate('findings') },
      { id: 'nav-cluster', group: 'Navigate', label: 'Distributed Cluster', sublabel: 'Corpus merge & HMAC workers', icon: Network, shortcut: '3', action: () => onNavigate('cluster') },
      { id: 'nav-operations', group: 'Navigate', label: 'Security Operations', sublabel: 'OSV, CISA KEV, EPSS & exports', icon: ShieldCheck, shortcut: '4', action: () => onNavigate('operations') },
      { id: 'nav-targets', group: 'Navigate', label: 'Targets & API', sublabel: 'Custom scans & harness controls', icon: Layers, shortcut: '5', action: () => onNavigate('targets') },
      { id: 'nav-creator', group: 'Navigate', label: 'Creator — Abdullah Ansar', sublabel: 'The maker behind the shield', icon: UserCheck, shortcut: '6', action: () => onNavigate('creator') },
      { id: 'act-scan', group: 'Actions', label: 'Run Full Workspace Scan', sublabel: 'Re-check files, OSV.dev, CISA KEV & EPSS', icon: RefreshCw, action: onRunScan },
      { id: 'act-ai', group: 'Actions', label: 'Open AI Assistant', sublabel: 'Defensive triage guidance', icon: Bot, shortcut: 'A', action: onOpenAi },
      { id: 'act-theme', group: 'Actions', label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode', icon: isDark ? Sun : Moon, shortcut: 'T', action: onToggleDark },
      { id: 'act-lang', group: 'Actions', label: 'Switch Language (English / اردو)', icon: Languages, action: onToggleLocale },
      { id: 'act-read', group: 'Actions', label: 'Read Page Aloud', icon: Volume2, action: onReadPage },
      { id: 'act-shortcuts', group: 'Actions', label: 'Keyboard Shortcuts', icon: Keyboard, shortcut: '?', action: onOpenShortcuts },
      { id: 'exp-sarif', group: 'Export', label: 'Download SARIF 2.1.0', sublabel: 'GitHub Code Scanning format', icon: Download, action: () => { window.location.assign('/api/export/sarif'); } },
      { id: 'exp-sbom', group: 'Export', label: 'Download CycloneDX 1.5 SBOM', sublabel: 'Software Bill of Materials', icon: Download, action: () => { window.location.assign('/api/export/sbom'); } },
      { id: 'exp-csv', group: 'Export', label: 'Download Findings CSV', sublabel: 'Formula-safe spreadsheet export', icon: Download, action: () => { window.location.assign('/api/export/csv'); } },
      { id: 'exp-audit', group: 'Export', label: 'Download Compliance Audit JSON', icon: Download, action: () => { window.location.assign('/api/compliance/export'); } },
    ];

    const findingItems: PaletteItem[] = findings.slice(0, 10).map((f) => ({
      id: `find-${f.id}`,
      group: 'Findings',
      label: `${f.id} — ${f.title}`,
      sublabel: `${f.severity.toUpperCase()} · ${f.location}`,
      icon: Bug,
      action: () => onSelectFinding(f.id),
    }));

    const all = [...base, ...findingItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        (it.sublabel ?? '').toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q)
    );
  }, [
    findings,
    isDark,
    onNavigate,
    onOpenAi,
    onOpenShortcuts,
    onReadPage,
    onRunScan,
    onSelectFinding,
    onToggleDark,
    onToggleLocale,
    query,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, items, onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs animate-backdrop-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick command palette"
        className="relative z-10 w-full max-w-xl rounded-xl border border-slate-200 dark:border-red-900/60 bg-white dark:bg-[#120608] shadow-[0_28px_70px_-18px_rgba(0,0,0,0.75)] overflow-hidden animate-fade-up"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-red-950/60">
          <Search className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, actions, exports, or findings…"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto py-2">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching commands or findings.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-start transition-colors ${
                    selected
                      ? 'bg-accent-soft text-accent'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-red-950/25'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 opacity-85" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{item.label}</div>
                      {item.sublabel && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.sublabel}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {item.group}
                    </span>
                    {item.shortcut && (
                      <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded border border-slate-200 dark:border-red-900/60 bg-slate-100 dark:bg-black/50 text-slate-600 dark:text-slate-300">
                        {item.shortcut}
                      </kbd>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
