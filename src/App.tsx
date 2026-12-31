import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUp,
  Bot,
  Bug,
  Languages,
  Layers,
  Menu,
  Network,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { AiAssistantPanel } from './components/AiAssistantPanel.tsx';
import { AmbientMotionBg } from './components/AmbientMotionBg.tsx';
import { AnimatedCursor } from './components/AnimatedCursor.tsx';
import { AnimatedNumber } from './components/AnimatedNumber.tsx';
import { ClusterView } from './components/ClusterView.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { CreatorSection } from './components/CreatorSection.tsx';
import { DualClock } from './components/DualClock.tsx';
import { FindingDetailDrawer } from './components/FindingDetailDrawer.tsx';
import { FindingsTable } from './components/FindingsTable.tsx';
import { MetricsCharts } from './components/MetricsCharts.tsx';
import { OperationsView } from './components/OperationsView.tsx';
import { ShortcutsModal } from './components/ShortcutsModal.tsx';
import { SiteFooter } from './components/SiteFooter.tsx';
import { SpotlightCard } from './components/SpotlightCard.tsx';
import { TargetsAndApiView } from './components/TargetsAndApiView.tsx';
import { ThemePopover } from './components/ThemePopover.tsx';
import { Toast } from './components/Toast.tsx';
import { useTelemetrySocket } from './hooks/useTelemetrySocket.ts';
import { TRANSLATIONS, type Locale, type ThemePresetId } from './i18n.ts';
import type { FindingRecord, TelemetryPoint } from './types.ts';
import { formatCompact, formatNumber } from './utils/formatters.ts';

type ViewId = 'overview' | 'findings' | 'cluster' | 'operations' | 'targets' | 'creator';

const VALID_THEME_IDS: ThemePresetId[] = [
  'cobalt',
  'emerald',
  'amber',
  'crimson',
  'violet',
  'cyan',
];

export default function App() {
  const {
    connectionState,
    runs,
    history,
    findings,
    cluster,
    operations,
    scanSummary,
    sampleFeedActive,
    connectedClients,
    isLoaded,
    errorMessage,
    clearError,
    toggleFeed,
    controlRun,
    updateFinding,
    resetSession,
    pushTelemetrySample,
    triggerMerge,
    updateClusterConfig,
    registerWorker,
    controlWorker,
    runFuzzBatch,
    runWorkspaceScan,
    updateScanConfig,
    scanCustomInput,
    toggleAssetDeltaScan,
    toggleIntegration,
  } = useTelemetrySocket();

  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [selectedRunId, setSelectedRunId] = useState<string>('all');
  const [selectedFindingId, setSelectedFindingId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [quickScanning, setQuickScanning] = useState(false);
  const [quickScanError, setQuickScanError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Default to dark theme for sleek high-contrast telemetry console
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('tracefuzz-theme-mode');
      return saved === null ? true : saved === 'dark';
    } catch {
      return true;
    }
  });

  const [themeId, setThemeId] = useState<ThemePresetId>(() => {
    try {
      const saved = window.localStorage.getItem('tracefuzz-theme-preset-v2') as ThemePresetId | null;
      return saved && VALID_THEME_IDS.includes(saved) ? saved : 'crimson';
    } catch {
      return 'crimson';
    }
  });

  const [locale, setLocale] = useState<Locale>(() => {
    try {
      return window.localStorage.getItem('tracefuzz-locale') === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [cursorEnabled, setCursorEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('tracefuzz-cursor');
      return saved === null ? true : saved === 'on';
    } catch {
      return true;
    }
  });

  const t = TRANSLATIONS[locale];

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('tracefuzz-theme-mode', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted iframes
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
    try {
      window.localStorage.setItem('tracefuzz-theme-preset-v2', themeId);
    } catch {
      // Ignore storage errors
    }
  }, [themeId]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ur' ? 'rtl' : 'ltr';
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    try {
      window.localStorage.setItem('tracefuzz-locale', locale);
    } catch {
      // Ignore storage errors
    }
  }, [locale]);

  useEffect(() => {
    try {
      window.localStorage.setItem('tracefuzz-cursor', cursorEnabled ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }
  }, [cursorEnabled]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    const onScroll = () => setShowScrollTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearInterval(id);
      window.removeEventListener('scroll', onScroll);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setShortcutsOpen(false);
        setAiOpen(false);
        setSelectedFindingId(null);
        setMobileNavOpen(false);
        return;
      }

      if (inField || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === '1') {
        setActiveView('overview');
      } else if (e.key === '2') {
        setActiveView('findings');
      } else if (e.key === '3') {
        setActiveView('cluster');
      } else if (e.key === '4') {
        setActiveView('operations');
      } else if (e.key === '5') {
        setActiveView('targets');
      } else if (e.key === '6') {
        setActiveView('creator');
      } else if (e.key.toLowerCase() === 'a') {
        setAiOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 't') {
        setIsDark((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const scopedRuns = useMemo(
    () => (selectedRunId === 'all' ? runs : runs.filter((r) => r.id === selectedRunId)),
    [runs, selectedRunId]
  );

  const scopedFindings = useMemo(
    () =>
      selectedRunId === 'all' ? findings : findings.filter((f) => f.runId === selectedRunId),
    [findings, selectedRunId]
  );

  const selectedFinding: FindingRecord | null = useMemo(() => {
    if (!selectedFindingId) return null;
    return findings.find((f) => f.id === selectedFindingId) ?? null;
  }, [findings, selectedFindingId]);

  const kpis = useMemo(() => {
    const totalExecPerSec = scopedRuns.reduce((sum, r) => sum + r.execPerSec, 0);
    const totalExecs = scopedRuns.reduce((sum, r) => sum + r.totalExecs, 0);
    const edgesCovered = scopedRuns.reduce((sum, r) => sum + r.edgesCovered, 0);
    const edgesTotal = scopedRuns.reduce((sum, r) => sum + r.edgesTotal, 0);
    const coveragePct = edgesTotal > 0 ? (edgesCovered / edgesTotal) * 100 : 0;
    const corpusSize = scopedRuns.reduce((sum, r) => sum + r.corpusSize, 0);
    const uniqueCrashes = scopedRuns.reduce((sum, r) => sum + r.uniqueCrashes, 0);
    const activeRuns = scopedRuns.filter((r) => r.status === 'running').length;
    const criticalCount = scopedFindings.filter((f) => f.severity === 'critical').length;
    const highCount = scopedFindings.filter((f) => f.severity === 'high').length;
    const openCount = scopedFindings.filter(
      (f) => f.status !== 'resolved' && f.status !== 'duplicate'
    ).length;

    return {
      totalExecPerSec,
      totalExecs,
      edgesCovered,
      edgesTotal,
      coveragePct,
      corpusSize,
      uniqueCrashes,
      activeRuns,
      criticalCount,
      highCount,
      openCount,
    };
  }, [scopedRuns, scopedFindings]);

  const chartPoints: TelemetryPoint[] = useMemo(() => {
    if (selectedRunId !== 'all') {
      return history[selectedRunId] ?? [];
    }
    const seriesList = runs.map((r) => history[r.id] ?? []).filter((arr) => arr.length > 0);
    if (seriesList.length === 0) return [];

    const maxLen = Math.max(...seriesList.map((s) => s.length));
    const totalEdgesPossible = runs.reduce((sum, r) => sum + r.edgesTotal, 0) || 1;
    const merged: TelemetryPoint[] = [];

    for (let i = 0; i < maxLen; i++) {
      let execSum = 0;
      let edgesSum = 0;
      let corpusSum = 0;
      let crashSum = 0;
      let latestTimestamp = '';
      let latestLabel = '';

      for (const series of seriesList) {
        const idx = series.length - maxLen + i;
        const sample = idx >= 0 ? series[idx] : series[0];
        if (!sample) continue;
        execSum += sample.execPerSec;
        edgesSum += sample.edgesCovered;
        corpusSum += sample.corpusSize;
        crashSum += sample.uniqueCrashes;
        if (!latestTimestamp || sample.timestamp > latestTimestamp) {
          latestTimestamp = sample.timestamp;
          latestLabel = sample.timeLabel;
        }
      }

      merged.push({
        timestamp: latestTimestamp,
        timeLabel: latestLabel,
        runId: 'all',
        execPerSec: execSum,
        edgesCovered: edgesSum,
        coveragePct: Number(((edgesSum / totalEdgesPossible) * 100).toFixed(2)),
        corpusSize: corpusSum,
        uniqueCrashes: crashSum,
      });
    }

    return merged;
  }, [history, runs, selectedRunId]);

  const handleQuickScan = async () => {
    if (quickScanning) return;
    setQuickScanning(true);
    setQuickScanError(null);
    try {
      await runWorkspaceScan(true);
    } catch (err) {
      setQuickScanError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setQuickScanning(false);
    }
  };

  const nextAutoScanCountdown = useMemo(() => {
    if (!scanSummary || !scanSummary.autoScanEnabled) return null;
    const dueMs = new Date(scanSummary.nextScanAt).getTime();
    if (!Number.isFinite(dueMs)) return null;
    const sec = Math.max(0, Math.round((dueMs - nowMs) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
  }, [scanSummary, nowMs]);

  const handleReadPage = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const onlineWorkers = cluster ? cluster.workers.filter((w) => w.status === 'online').length : 0;
    const shadowAssets = operations
      ? operations.assets.filter((a) => a.discovered === 'shadow').length
      : 0;
    const verifiedPatches = findings.filter((f) => f.patchVerified).length;
    const activeDisclosures = findings.filter(
      (f) => f.disclosureStage !== 'internal' && f.disclosureStage !== 'disclosed'
    ).length;

    const narration =
      locale === 'ur'
        ? activeView === 'overview'
          ? `ٹریس فز جائزہ۔ موجودہ عمل کی رفتار ${Math.round(kpis.totalExecPerSec)} فی سیکنڈ ہے، برانچ کوریج ${kpis.coveragePct.toFixed(1)} فیصد ہے، اور کل منفرد کریشز ${kpis.uniqueCrashes} ہیں۔ ${onlineWorkers} ورکرز آن لائن ہیں۔`
          : activeView === 'findings'
            ? `اس وقت ${scopedFindings.length} درجہ بند خرابیاں موجود ہیں جن میں ${kpis.criticalCount} انتہائی اہم اور ${kpis.highCount} زیادہ شدت کی ہیں۔`
            : activeView === 'cluster' && cluster
              ? `کلسٹر میں ${onlineWorkers} ورکرز منسلک ہیں، کارپس ریویژن ${cluster.corpusRevision} ہے اور ${cluster.totalCrashesDeduplicated} ڈپلیکیٹ کریشز ضم کیے جا چکے ہیں۔`
              : activeView === 'operations' && operations
                ? `آپریشنز اور گورننس۔ کل ${operations.assets.length} نگرانی شدہ اثاثے ہیں جن میں ${shadowAssets} غیر شناخت شدہ اثاثے شامل ہیں۔ ${verifiedPatches} پیچز کی تصدیق ہو چکی ہے اور ${activeDisclosures} کوآرڈینیٹڈ ڈسکلوزر جاری ہیں۔`
                : `کل ${runs.length} فزنگ اہداف رجسٹرڈ ہیں۔`
        : activeView === 'overview'
          ? `TraceFuzz Overview. Execution speed is ${formatNumber(kpis.totalExecPerSec)} executions per second. Branch coverage is ${kpis.coveragePct.toFixed(1)} percent across ${formatNumber(kpis.edgesCovered)} edges. There are ${kpis.uniqueCrashes} unique crashes, with ${kpis.criticalCount} critical and ${kpis.openCount} open findings. ${onlineWorkers} worker nodes are online.`
          : activeView === 'findings'
            ? `Triaged Findings view. Showing ${scopedFindings.length} deduplicated records, including ${kpis.criticalCount} critical and ${kpis.highCount} high severity items.`
            : activeView === 'cluster' && cluster
              ? `Distributed Cluster view. ${onlineWorkers} of ${cluster.workers.length} workers are online at master corpus revision ${cluster.corpusRevision}, with ${cluster.totalDuplicatesDropped} duplicate inputs dropped and ${cluster.totalCrashesDeduplicated} crashes deduplicated.`
              : activeView === 'operations' && operations
                ? `Operations and Governance view. Monitoring ${operations.assets.length} assets across all surfaces, including ${shadowAssets} shadow-discovered assets. ${verifiedPatches} patch checks are verified and ${activeDisclosures} coordinated vendor disclosures are active.`
                : `Targets and API view. ${runs.length} fuzz target harnesses are registered.`;

    const utterance = new SpeechSynthesisUtterance(narration);
    utterance.lang = locale === 'ur' ? 'ur-PK' : 'en-US';
    utterance.rate = 0.98;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const navItems: Array<{ id: ViewId; label: string; icon: typeof Activity }> = [
    { id: 'overview', label: t.navOverview, icon: Activity },
    { id: 'findings', label: t.navFindings, icon: Bug },
    { id: 'cluster', label: t.navCluster, icon: Network },
    { id: 'operations', label: t.navOperations, icon: ShieldCheck },
    { id: 'targets', label: t.navTargets, icon: Layers },
    { id: 'creator', label: t.navCreator, icon: UserCheck },
  ];

  const selectedTargetLabel =
    selectedRunId === 'all'
      ? `${t.allTargets} (${runs.length})`
      : runs.find((r) => r.id === selectedRunId)?.name ?? selectedRunId;

  const viewBreadcrumb =
    activeView === 'overview'
      ? t.breadcrumbOverview
      : activeView === 'findings'
        ? t.breadcrumbFindings
        : activeView === 'cluster'
          ? t.breadcrumbCluster
          : activeView === 'operations'
            ? t.breadcrumbOperations
            : activeView === 'targets'
              ? t.breadcrumbTargets
              : t.breadcrumbCreator;

  const connectionLabel =
    connectionState === 'connected'
      ? t.wsConnected
      : connectionState === 'reconnecting'
        ? t.wsReconnecting
        : t.wsConnecting;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white theme-sidebar border-e border-slate-200 dark:border-red-950/50">
      {/* Brand */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-red-950/40 shrink-0">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('overview');
            setMobileNavOpen(false);
          }}
          className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 flex items-center gap-2.5 group"
        >
          <span
            className="w-2.5 h-2.5 rounded-xs shrink-0 fx-brand-gem"
            style={{ backgroundColor: 'var(--accent-bright)' }}
            aria-hidden="true"
          />
          <span className="transition-colors group-hover:text-accent">{t.brand}</span>
        </a>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="p-3 space-y-0.5" aria-label="Primary navigation">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveView(id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-all duration-200 whitespace-nowrap shrink-0 hover:translate-x-0.5 rtl:hover:-translate-x-0.5 ${
                active
                  ? 'bg-accent-soft text-accent shadow-[inset_0_0_0_1px_var(--accent-border)]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-red-950/25 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {label}
              </span>
              {id === 'findings' && (
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {findings.length}
                </span>
              )}
              {id === 'cluster' && cluster && (
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {cluster.workers.filter((w) => w.status === 'online').length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Target Scope Selector */}
      <div className="px-3 pt-4 pb-3 border-t border-slate-100 dark:border-slate-800/80 flex-1 overflow-y-auto">
        <div className="px-2 mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {t.targetScope}
        </div>
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedRunId('all');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors ${
              selectedRunId === 'all'
                ? 'bg-accent-soft text-accent font-medium'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="truncate">{t.allTargets}</span>
            <span className="font-mono text-[11px] tabular-nums">{runs.length}</span>
          </button>

          {runs.map((run) => (
            <button
              key={run.id}
              type="button"
              onClick={() => {
                setSelectedRunId(run.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex flex-col items-start px-2.5 py-2 text-start rounded-md transition-colors ${
                selectedRunId === run.id
                  ? 'bg-accent-soft text-accent'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="font-mono text-xs truncate w-full">{run.name}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                {run.coveragePct.toFixed(1)}% · {run.status === 'running' ? 'live' : 'paused'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Live WebSocket Telemetry Footer */}
      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800/90 text-[11px] text-slate-500 dark:text-slate-400 space-y-1 shrink-0">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              connectionState === 'connected'
                ? 'bg-teal-500 dark:bg-teal-400 animate-pulse-soft'
                : 'bg-amber-500'
            }`}
            aria-hidden="true"
          />
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {connectionLabel}
          </span>
        </div>
        <div className="font-mono tabular-nums">
          {connectedClients} viewer{connectedClients === 1 ? '' : 's'} ·{' '}
          {sampleFeedActive ? t.streamOn : t.streamPaused}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 theme-canvas text-slate-900 dark:text-slate-100 flex dashboard-backdrop">
      <AmbientMotionBg isDark={isDark} themeId={themeId} />
      <AnimatedCursor enabled={cursorEnabled} />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen relative z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-backdrop-in"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 h-full max-w-[85vw] animate-slide-in-left">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top Bar Contract */}
        <header className="h-14 sticky top-0 z-30 bg-white/90 theme-sidebar backdrop-blur-md border-b border-slate-200 dark:border-red-950/45 px-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ms-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 overflow-hidden">
              <span className="text-slate-500 dark:text-slate-400 hidden 2xl:inline truncate max-w-[180px]">
                {selectedTargetLabel}
              </span>
              <span
                className="text-slate-300 dark:text-slate-700 hidden 2xl:inline shrink-0"
                aria-hidden="true"
              >
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {viewBreadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Command Palette Trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open quick command palette"
              title="Search & commands (Ctrl+K)"
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-red-950/60 bg-slate-50/80 dark:bg-black/35 rounded-md hover:border-accent hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Search…</span>
              <kbd className="hidden xl:inline px-1 py-0.5 text-[10px] font-mono rounded border border-slate-200 dark:border-red-900/60 bg-white dark:bg-black/50">
                Ctrl K
              </kbd>
            </button>

            <DualClock localLabel={t.localTime} utcLabel={t.utcTime} />

            {/* English / Urdu Toggle */}
            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === 'en' ? 'ur' : 'en'))}
              aria-label="Switch language between English and Urdu"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
              <span>{locale === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            {/* Read Page (Speech Synthesis) */}
            <button
              type="button"
              onClick={handleReadPage}
              aria-label={isSpeaking ? t.stopReading : t.readPage}
              title={isSpeaking ? t.stopReading : t.readPage}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isSpeaking
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isSpeaking ? (
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">
                {isSpeaking ? t.stopReading : t.readPage}
              </span>
            </button>

            {/* 6 Themes + Dark/Light + Cursor Popover */}
            <ThemePopover
              isDark={isDark}
              onToggleDark={setIsDark}
              themeId={themeId}
              onChangeTheme={setThemeId}
              cursorEnabled={cursorEnabled}
              onToggleCursor={setCursorEnabled}
              locale={locale}
              labels={{
                themes: t.themes,
                modeDark: t.modeDark,
                modeLight: t.modeLight,
                animatedCursor: t.animatedCursor,
              }}
            />

            {/* Primary Stream Control */}
            <button
              type="button"
              onClick={() => void toggleFeed(!sampleFeedActive)}
              aria-label={sampleFeedActive ? t.pauseStream : t.resumeStream}
              title={sampleFeedActive ? t.pauseStream : t.resumeStream}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-red-950/60 bg-slate-50/70 dark:bg-black/35 rounded-md hover:border-accent hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {sampleFeedActive ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span className="hidden 2xl:inline">{t.pauseStream}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  <span className="hidden 2xl:inline">{t.resumeStream}</span>
                </>
              )}
            </button>

            {/* AI Assistant Top-Right Action Button */}
            <button
              type="button"
              onClick={() => setAiOpen((prev) => !prev)}
              aria-expanded={aiOpen}
              aria-label={t.aiAssistant}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#ef4444] hover:bg-[#dc2626] shadow-[0_6px_18px_-6px_rgba(239,68,68,0.65)] fx-btn-shimmer transition-all active:scale-[0.97] whitespace-nowrap shrink-0"
            >
              <Bot className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.aiAssistant}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto pb-20">
          {(errorMessage || quickScanError) && (
            <div
              role="alert"
              className="px-4 py-3 text-xs rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 flex items-center justify-between gap-3"
            >
              <span>{quickScanError ?? errorMessage}</span>
              <button
                type="button"
                onClick={() => {
                  setQuickScanError(null);
                  clearError();
                }}
                aria-label="Dismiss error message"
                className="p-0.5 rounded hover:bg-red-200/60 dark:hover:bg-red-900/50 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {!isLoaded ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading dashboard">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-[340px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
            </div>
          ) : (
            <div key={activeView} className="space-y-5">
              {activeView === 'overview' && (
                <>
                  {/* Compact Live Intelligence & Auto-Scan Status Strip */}
                  {scanSummary && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-red-950/50 bg-white/80 theme-surface text-xs animate-fade-up">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-sans font-medium text-slate-800 dark:text-slate-100">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              scanSummary.osvStatus === 'online'
                                ? 'bg-emerald-500 dark:bg-emerald-400 animate-pulse-soft'
                                : 'bg-amber-500 dark:bg-amber-400'
                            }`}
                            aria-hidden="true"
                          />
                          {locale === 'ur' ? 'لائیو اسکینر' : 'Live Intel'}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          {formatNumber(scanSummary.filesScanned)}{' '}
                          {locale === 'ur' ? 'فائلیں' : 'files'}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span>
                          {formatNumber(scanSummary.dependenciesChecked)}{' '}
                          {locale === 'ur' ? 'npm پیکیجز' : 'npm deps'}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            scanSummary.osvStatus === 'online'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          OSV {scanSummary.osvStatus}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span
                          title={
                            scanSummary.cisaTotalKev > 0
                              ? `${formatNumber(scanSummary.cisaTotalKev)} CISA KEV catalog entries`
                              : 'CISA Known Exploited Vulnerabilities feed'
                          }
                          className={
                            scanSummary.cisaStatus === 'online'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          CISA KEV {scanSummary.cisaStatus}
                          {scanSummary.cisaCatalogVersion
                            ? ` v${scanSummary.cisaCatalogVersion}`
                            : ''}
                        </span>
                        <span
                          className="text-slate-300 dark:text-slate-700 hidden md:inline"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 hidden md:inline">
                          {scanSummary.durationMs}ms
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {nextAutoScanCountdown && (
                          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden sm:inline">
                            {locale === 'ur'
                              ? `اگلا: ${nextAutoScanCountdown}`
                              : `Next: ${nextAutoScanCountdown}`}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void updateScanConfig({
                              autoScanEnabled: !scanSummary.autoScanEnabled,
                            })
                          }
                          aria-pressed={scanSummary.autoScanEnabled}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                            scanSummary.autoScanEnabled
                              ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 bg-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          {locale === 'ur'
                            ? scanSummary.autoScanEnabled
                              ? 'خودکار آن'
                              : 'خودکار بند'
                            : scanSummary.autoScanEnabled
                              ? 'Auto ON'
                              : 'Auto OFF'}
                        </button>
                        <select
                          aria-label="Automatic scan interval"
                          value={scanSummary.autoScanIntervalSec}
                          onChange={(e) =>
                            void updateScanConfig({
                              autoScanIntervalSec: Number(e.target.value),
                            })
                          }
                          className="px-2 py-1 rounded-md text-[11px] font-mono border border-slate-200 dark:border-red-900/50 bg-slate-50 dark:bg-black/40 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-accent"
                        >
                          <option value={60}>1m</option>
                          <option value={300}>5m</option>
                          <option value={900}>15m</option>
                          <option value={3600}>1h</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleQuickScan()}
                          disabled={quickScanning}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-red-900/60 bg-slate-50 dark:bg-red-950/30 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-red-950/55 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 text-accent ${quickScanning ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>
                            {quickScanning
                              ? locale === 'ur'
                                ? 'اسکین جاری...'
                                : 'Scanning...'
                              : locale === 'ur'
                                ? 'مکمل اسکین'
                                : 'Run Scan'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 4-Column KPI Strip */}
                  <section
                    aria-label="Key telemetry metrics"
                    className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
                  >
                    <SpotlightCard
                      edgeTrace
                      className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-1"
                    >
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {t.kpiExecSpeed}
                      </div>
                      <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                        <AnimatedNumber value={kpis.totalExecPerSec} formatter={(v) => formatNumber(Math.round(v))} />
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ms-1">
                          {t.kpiExecUnit}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {formatCompact(kpis.totalExecs)} {t.kpiTotalExecs}
                      </div>
                    </SpotlightCard>

                    <SpotlightCard
                      edgeTrace
                      className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-2"
                    >
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {t.kpiCoverage}
                      </div>
                      <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                        <AnimatedNumber value={kpis.coveragePct} formatter={(v) => v.toFixed(2)} />
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ms-0.5">
                          %
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {formatNumber(kpis.edgesCovered)} / {formatNumber(kpis.edgesTotal)}{' '}
                        {t.kpiEdges}
                      </div>
                    </SpotlightCard>

                    <SpotlightCard
                      edgeTrace
                      className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-3"
                    >
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {t.kpiCrashes}
                      </div>
                      <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                        <AnimatedNumber value={kpis.uniqueCrashes} formatter={(v) => formatNumber(Math.round(v))} />
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {kpis.criticalCount} {t.kpiCritical} · {kpis.highCount} {t.kpiHigh} ·{' '}
                        {kpis.openCount} {t.kpiOpen}
                      </div>
                    </SpotlightCard>

                    <SpotlightCard
                      edgeTrace
                      className="border border-slate-200 bg-white theme-surface rounded-lg p-5 animate-fade-up animate-delay-4"
                    >
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {t.kpiCorpus}
                      </div>
                      <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                        <AnimatedNumber value={kpis.corpusSize} formatter={(v) => formatNumber(Math.round(v))} />
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums font-mono">
                        {cluster
                          ? `${cluster.workers.filter((w) => w.status === 'online').length} ${t.kpiWorkers} · rev #${cluster.corpusRevision}`
                          : `${kpis.activeRuns} / ${scopedRuns.length}`}
                      </div>
                    </SpotlightCard>
                  </section>

                  {/* Live Charts */}
                  <div className="animate-fade-up animate-delay-3">
                    <MetricsCharts
                      points={chartPoints}
                      selectedTargetLabel={selectedTargetLabel}
                      isDark={isDark}
                      themeId={themeId}
                    />
                  </div>

                  {/* Recent Findings Table */}
                  <div className="animate-fade-up animate-delay-3">
                    <FindingsTable
                      findings={scopedFindings}
                      onSelectFinding={(f) => setSelectedFindingId(f.id)}
                      onUpdateFinding={updateFinding}
                      compact
                      onViewAll={() => setActiveView('findings')}
                    />
                  </div>
                </>
              )}

              {activeView === 'findings' && (
                <div className="animate-fade-up">
                  <FindingsTable
                    findings={scopedFindings}
                    onSelectFinding={(f) => setSelectedFindingId(f.id)}
                    onUpdateFinding={updateFinding}
                  />
                </div>
              )}

              {activeView === 'cluster' && (
                <div className="animate-fade-up">
                  <ClusterView
                    cluster={cluster}
                    runs={runs}
                    onTriggerMerge={triggerMerge}
                    onUpdateClusterConfig={updateClusterConfig}
                    onRegisterWorker={registerWorker}
                    onControlWorker={controlWorker}
                    onRunFuzzBatch={runFuzzBatch}
                  />
                </div>
              )}

              {activeView === 'operations' && (
                <div className="animate-fade-up">
                  <OperationsView
                    operations={operations}
                    findings={findings}
                    onToggleAssetDelta={toggleAssetDeltaScan}
                    onToggleIntegration={toggleIntegration}
                    onUpdateFinding={updateFinding}
                    onSelectFinding={(f) => setSelectedFindingId(f.id)}
                  />
                </div>
              )}

              {activeView === 'targets' && (
                <div className="animate-fade-up">
                  <TargetsAndApiView
                    runs={runs}
                    onControlRun={controlRun}
                    onResetSession={resetSession}
                    onPushTelemetry={pushTelemetrySample}
                    onRunWorkspaceScan={runWorkspaceScan}
                    onScanCustomInput={scanCustomInput}
                  />
                </div>
              )}

              {activeView === 'creator' && (
                <CreatorSection locale={locale} onNotify={notify} />
              )}
            </div>
          )}
        </main>

        <SiteFooter
          onNavigate={(view) => {
            setActiveView(view);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      </div>

      {/* Back to Top Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className={`fixed bottom-5 z-40 p-2.5 rounded-full border border-[var(--accent-border)] bg-white/90 dark:bg-[#140608]/90 text-accent shadow-lg backdrop-blur-md hover:scale-105 transition-transform animate-fade-up ${
            locale === 'ur' ? 'left-5' : 'right-5'
          }`}
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {/* AI Assistant Slide-Over Panel */}
      <AiAssistantPanel
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        locale={locale}
        labels={{
          aiTitle: t.aiTitle,
          aiSubtitle: t.aiSubtitle,
          aiPlaceholder: t.aiPlaceholder,
          aiSend: t.aiSend,
          aiThinking: t.aiThinking,
          aiWelcome: t.aiWelcome,
          aiQuick1: t.aiQuick1,
          aiQuick2: t.aiQuick2,
          aiQuick3: t.aiQuick3,
        }}
      />

      {/* Slide-over Finding Detail Drawer */}
      <FindingDetailDrawer
        finding={selectedFinding}
        onClose={() => setSelectedFindingId(null)}
        onUpdateFinding={updateFinding}
        locale={locale}
      />

      {/* Quick Command Palette (Ctrl+K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        findings={findings}
        isDark={isDark}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectFinding={(id) => {
          setActiveView('findings');
          setSelectedFindingId(id);
        }}
        onRunScan={() => void handleQuickScan()}
        onToggleDark={() => setIsDark((prev) => !prev)}
        onToggleLocale={() => setLocale((prev) => (prev === 'en' ? 'ur' : 'en'))}
        onOpenAi={() => setAiOpen(true)}
        onReadPage={handleReadPage}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {/* Keyboard Shortcuts Modal (?) */}
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Toast Notification */}
      <Toast message={toastMsg} />
    </div>
  );
}
