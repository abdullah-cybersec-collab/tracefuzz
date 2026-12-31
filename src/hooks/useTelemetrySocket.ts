import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClusterState,
  DashboardSnapshot,
  DisclosureStage,
  FindingRecord,
  FuzzRun,
  MergeEvent,
  OperationsState,
  ReviewStatus,
  Severity,
  TelemetryPoint,
  TriageStatus,
  WorkspaceScanSummary,
  WsMessage,
} from '../types.ts';

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

const MAX_HISTORY_CLIENT = 180;

export function useTelemetrySocket() {
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [runs, setRuns] = useState<FuzzRun[]>([]);
  const [history, setHistory] = useState<Record<string, TelemetryPoint[]>>({});
  const [findings, setFindings] = useState<FindingRecord[]>([]);
  const [cluster, setCluster] = useState<ClusterState | null>(null);
  const [operations, setOperations] = useState<OperationsState | null>(null);
  const [scanSummary, setScanSummary] = useState<WorkspaceScanSummary | null>(null);
  const [sampleFeedActive, setSampleFeedActive] = useState<boolean>(true);
  const [connectedClients, setConnectedClients] = useState<number>(1);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef<number>(0);
  const unmountedRef = useRef<boolean>(false);

  const clearError = useCallback(() => {
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = null;
    }
    setErrorMessage(null);
  }, []);

  const reportError = useCallback((msg: string) => {
    setErrorMessage(msg);
    if (errorTimerRef.current !== null) {
      window.clearTimeout(errorTimerRef.current);
    }
    errorTimerRef.current = window.setTimeout(() => {
      if (!unmountedRef.current) setErrorMessage(null);
    }, 6000);
  }, []);

  const applySnapshot = useCallback((snapshot: DashboardSnapshot) => {
    setRuns(snapshot.runs);
    setHistory(snapshot.history);
    setFindings(snapshot.findings);
    setCluster(snapshot.cluster);
    setOperations(snapshot.operations);
    if (snapshot.scanSummary) setScanSummary(snapshot.scanSummary);
    setSampleFeedActive(snapshot.sampleFeedActive);
    setConnectedClients(snapshot.connectedClients);
    setLastUpdated(snapshot.serverTime);
    setIsLoaded(true);
    setErrorMessage(null);
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    setConnectionState(reconnectAttemptRef.current > 0 ? 'reconnecting' : 'connecting');

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      if (unmountedRef.current) return;
      reconnectAttemptRef.current = 0;
      setConnectionState('connected');
      setErrorMessage(null);
    };

    ws.onmessage = (event) => {
      if (unmountedRef.current) return;
      let msg: WsMessage;
      try {
        msg = JSON.parse(event.data) as WsMessage;
      } catch {
        return;
      }

      switch (msg.type) {
        case 'init':
        case 'reset':
          applySnapshot(msg.payload);
          break;
        case 'telemetry:tick': {
          const { run, point } = msg.payload;
          setRuns((prev) => {
            const exists = prev.some((r) => r.id === run.id);
            if (!exists) return [...prev, run];
            return prev.map((r) => (r.id === run.id ? run : r));
          });
          setHistory((prev) => {
            const existing = prev[run.id] ?? [];
            const nextList = [...existing, point];
            if (nextList.length > MAX_HISTORY_CLIENT) {
              nextList.splice(0, nextList.length - MAX_HISTORY_CLIENT);
            }
            return { ...prev, [run.id]: nextList };
          });
          setLastUpdated(point.timestamp);
          break;
        }
        case 'run:updated': {
          const updated = msg.payload;
          setRuns((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
          break;
        }
        case 'finding:created': {
          const incoming = msg.payload;
          // Idempotent insert to prevent duplicates across reconnect races
          setFindings((prev) => {
            if (prev.some((f) => f.id === incoming.id)) return prev;
            return [incoming, ...prev];
          });
          setLastUpdated(incoming.discoveredAt);
          break;
        }
        case 'finding:updated': {
          const updated = msg.payload;
          setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
          break;
        }
        case 'cluster:updated': {
          setCluster(msg.payload);
          break;
        }
        case 'worker:updated': {
          const updatedWorker = msg.payload;
          setCluster((prev) => {
            if (!prev) return prev;
            const exists = prev.workers.some((w) => w.id === updatedWorker.id);
            return {
              ...prev,
              workers: exists
                ? prev.workers.map((w) => (w.id === updatedWorker.id ? updatedWorker : w))
                : [...prev.workers, updatedWorker],
            };
          });
          break;
        }
        case 'corpus:merged': {
          setCluster(msg.payload.cluster);
          setLastUpdated(msg.payload.event.timestamp);
          break;
        }
        case 'operations:updated': {
          setOperations(msg.payload);
          break;
        }
        case 'scan:summary': {
          setScanSummary(msg.payload);
          break;
        }
        case 'feed:status': {
          setSampleFeedActive(msg.payload.sampleFeedActive);
          setConnectedClients(msg.payload.connectedClients);
          break;
        }
      }
    };

    ws.onclose = () => {
      if (unmountedRef.current) return;
      setConnectionState('reconnecting');
      const delay = Math.min(8000, 1000 * Math.pow(1.5, reconnectAttemptRef.current));
      reconnectAttemptRef.current += 1;
      reconnectTimerRef.current = window.setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [applySnapshot]);

  useEffect(() => {
    unmountedRef.current = false;

    // Initial HTTP snapshot for immediate first paint even before WS upgrade completes
    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load telemetry'))))
      .then((data: DashboardSnapshot) => {
        if (!unmountedRef.current) {
          applySnapshot(data);
        }
      })
      .catch(() => {
        if (!unmountedRef.current) {
          setErrorMessage('Unable to reach telemetry server. Retrying connection.');
        }
      });

    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (errorTimerRef.current !== null) {
        window.clearTimeout(errorTimerRef.current);
      }
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [applySnapshot, connect]);

  const toggleFeed = useCallback(
    async (active: boolean) => {
      setSampleFeedActive(active);
      try {
        const res = await fetch('/api/feed/control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ active }),
        });
        if (!res.ok) throw new Error('Failed to update fuzzer state');
      } catch (err) {
        setSampleFeedActive(!active);
        reportError(err instanceof Error ? err.message : 'Failed to update fuzzer state');
      }
    },
    [reportError]
  );

  const controlRun = useCallback(
    async (runId: string, action: 'pause' | 'resume') => {
      try {
        const res = await fetch(`/api/runs/${encodeURIComponent(runId)}/control`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        if (!res.ok) throw new Error('Failed to update target run');
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to update target run');
      }
    },
    [reportError]
  );

  const updateFinding = useCallback(
    async (
      id: string,
      patch: {
        status?: TriageStatus;
        severity?: Severity;
        reviewStatus?: ReviewStatus;
        disclosureStage?: DisclosureStage;
        patchVerified?: boolean;
      }
    ) => {
      try {
        const res = await fetch(`/api/findings/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (!res.ok) throw new Error('Failed to update finding');
        const data = (await res.json()) as { finding: FindingRecord };
        setFindings((prev) => prev.map((f) => (f.id === data.finding.id ? data.finding : f)));
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to update finding');
      }
    },
    [reportError]
  );

  const resetSession = useCallback(async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to clear and re-scan');
      const snapshot = (await res.json()) as DashboardSnapshot;
      applySnapshot(snapshot);
    } catch (err) {
      reportError(err instanceof Error ? err.message : 'Failed to clear and re-scan');
    }
  }, [applySnapshot, reportError]);

  const pushTelemetrySample = useCallback(
    async (payload: {
      runId: string;
      execPerSec: number;
      coveragePct: number;
      corpusSize: number;
      uniqueCrashes: number;
    }) => {
      const res = await fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error('Failed to ingest telemetry sample');
      }
    },
    []
  );

  const triggerMerge = useCallback(async () => {
    const res = await fetch('/api/cluster/merge', { method: 'POST' });
    if (!res.ok) {
      throw new Error('Failed to trigger corpus merge');
    }
    const data = (await res.json()) as { event: MergeEvent; cluster: ClusterState };
    setCluster(data.cluster);
  }, []);

  const updateClusterConfig = useCallback(
    async (patch: { autoMergeEnabled?: boolean; mergeIntervalSec?: number }) => {
      try {
        const res = await fetch('/api/cluster/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          throw new Error('Failed to update cluster schedule');
        }
        const data = (await res.json()) as { cluster: ClusterState };
        setCluster(data.cluster);
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to update cluster schedule');
      }
    },
    [reportError]
  );

  const registerWorker = useCallback(
    async (payload: { id: string; region: string; runId: string }) => {
      const res = await fetch('/api/cluster/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? 'Failed to register worker');
      }
      const data = (await res.json()) as { cluster: ClusterState };
      setCluster(data.cluster);
    },
    []
  );

  const controlWorker = useCallback(
    async (workerId: string, action: 'pause' | 'resume' | 'remove') => {
      try {
        const res = await fetch(`/api/cluster/workers/${encodeURIComponent(workerId)}/control`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        });
        if (!res.ok) {
          throw new Error('Failed to control worker node');
        }
        if (action === 'remove') {
          const data = (await res.json()) as { cluster: ClusterState };
          setCluster(data.cluster);
        }
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to control worker node');
      }
    },
    [reportError]
  );

  const runFuzzBatch = useCallback(async () => {
    const res = await fetch('/api/cluster/fuzz-batch', { method: 'POST' });
    if (!res.ok) {
      throw new Error('Failed to run real fuzz burst');
    }
    const data = (await res.json()) as {
      ok: boolean;
      burst: { totalExecutions: number; newCorpusCount: number; newFindingsCount: number };
      mergeEvent: MergeEvent;
      cluster: ClusterState;
    };
    setCluster(data.cluster);
    return data;
  }, []);

  const runWorkspaceScan = useCallback(
    async (full = false) => {
      const res = await fetch('/api/scan/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full }),
      });
      if (!res.ok) {
        throw new Error('Failed to run workspace scan');
      }
      const data = (await res.json()) as {
        ok: boolean;
        summary: {
          filesScanned: number;
          filesSkippedDelta: number;
          dependenciesChecked: number;
          osvStatus: 'online' | 'offline';
          newFindings: number;
          advisoriesCount: number;
          durationMs: number;
        };
        snapshot: DashboardSnapshot;
      };
      applySnapshot(data.snapshot);
      return data.summary;
    },
    [applySnapshot]
  );

  const updateScanConfig = useCallback(
    async (patch: { autoScanEnabled?: boolean; autoScanIntervalSec?: number }) => {
      try {
        const res = await fetch('/api/scan/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (!res.ok) throw new Error('Failed to update auto-scan schedule');
        const data = (await res.json()) as { scanSummary: WorkspaceScanSummary };
        setScanSummary(data.scanSummary);
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to update auto-scan schedule');
      }
    },
    [reportError]
  );

  const scanCustomInput = useCallback(
    async (payload: { mode: 'code' | 'manifest'; filename: string; content: string }) => {
      const res = await fetch('/api/scan/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        target?: string;
        totalMatches?: number;
        newFindings?: number;
        duplicates?: number;
        osvStatus?: 'online' | 'offline';
        advisoriesAdded?: number;
      };
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to scan submitted input');
      }
      return data;
    },
    []
  );

  const toggleAssetDeltaScan = useCallback(
    async (assetId: string) => {
      try {
        const res = await fetch(
          `/api/operations/assets/${encodeURIComponent(assetId)}/toggle-delta`,
          { method: 'POST' }
        );
        if (!res.ok) throw new Error('Failed to toggle delta scan');
        const data = (await res.json()) as { operations: OperationsState };
        setOperations(data.operations);
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to toggle delta scan');
      }
    },
    [reportError]
  );

  const toggleIntegration = useCallback(
    async (integrationId: string) => {
      try {
        const res = await fetch(
          `/api/operations/integrations/${encodeURIComponent(integrationId)}/toggle`,
          { method: 'POST' }
        );
        if (!res.ok) throw new Error('Failed to toggle integration');
        const data = (await res.json()) as { operations: OperationsState };
        setOperations(data.operations);
      } catch (err) {
        reportError(err instanceof Error ? err.message : 'Failed to toggle integration');
      }
    },
    [reportError]
  );

  return {
    connectionState,
    runs,
    history,
    findings,
    cluster,
    operations,
    scanSummary,
    sampleFeedActive,
    connectedClients,
    lastUpdated,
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
  };
}
