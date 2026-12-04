import { ManualClock } from '@request-cinema/cinema-engine';
import { RequestCinema } from '@request-cinema/cinema-react';
import {
  fanOutSearchFixture,
  queueConsumerFixture,
  retryStormFixture,
  shopCheckoutFixture,
} from '@request-cinema/test-kit';
import { type Span, type Trace, asSpanId, findSpan } from '@request-cinema/trace-model';
import type React from 'react';
import { useCallback, useMemo, useState } from 'react';
import { AppHeader, type ServerStatus } from './features/header/AppHeader.js';
import { ImportModal } from './features/import/ImportModal.js';
import { InspectorPanel } from './features/inspector/InspectorPanel.js';
import { PlayerControls } from './features/player/PlayerControls.js';
import { type TraceSource, useSourceStore } from './features/server/source-store.js';
import {
  SERVER_URL,
  useSendTraceToServer,
  useServerTrace,
  useServerTraceList,
} from './features/server/trace-queries.js';
import { ShortcutsModal } from './features/shortcuts/ShortcutsModal.js';
import { useKeyboardShortcuts } from './features/shortcuts/useKeyboardShortcuts.js';
import { TableView } from './features/table-view/TableView.js';

export function App(): React.JSX.Element {
  // Built-in traces
  const defaultTraces = useMemo(
    () => [
      shopCheckoutFixture(),
      fanOutSearchFixture(),
      retryStormFixture(),
      queueConsumerFixture(),
    ],
    [],
  );

  const [traces, setTraces] = useState<Trace[]>(defaultTraces);
  const [activeTraceId, setActiveTraceId] = useState<string>(() => defaultTraces[0]?.traceId ?? '');
  const [selectedSpan, setSelectedSpan] = useState<Span | null>(null);

  // View state
  const [viewMode, setViewMode] = useState<'map' | 'table'>('map');
  const [colorBlindSafe, setColorBlindSafe] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Live server: list and active trace come from TanStack Query, source and selection from Zustand
  const source = useSourceStore((s) => s.source);
  const setSource = useSourceStore((s) => s.setSource);
  const serverTraceId = useSourceStore((s) => s.serverTraceId);
  const selectServerTrace = useSourceStore((s) => s.selectServerTrace);
  const isServer = source === 'server';
  const serverList = useServerTraceList(isServer);
  const serverTraces = serverList.data?.traces ?? [];
  const serverActiveId = serverTraceId ?? serverTraces[0]?.traceId ?? null;
  const serverTrace = useServerTrace(isServer ? serverActiveId : null);
  const sendToServer = useSendTraceToServer();

  // Master Clock
  const clock = useMemo(() => new ManualClock(0), []);

  const localActiveTrace = useMemo(() => {
    return traces.find((t) => t.traceId === activeTraceId) ?? defaultTraces[0];
  }, [traces, activeTraceId, defaultTraces]);

  const activeTrace = isServer ? serverTrace.data : localActiveTrace;

  const handleSelectTrace = useCallback(
    (traceId: string) => {
      if (isServer) selectServerTrace(traceId);
      else setActiveTraceId(traceId);
      setSelectedSpan(null);
      clock.seek(0);
    },
    [isServer, selectServerTrace, clock],
  );

  const handleSourceChange = (next: TraceSource) => {
    setSource(next);
    setSelectedSpan(null);
    clock.seek(0);
  };

  const handleImport = (newTrace: Trace) => {
    setTraces((prev) => [newTrace, ...prev]);
    setActiveTraceId(newTrace.traceId);
    setSelectedSpan(null);
    clock.seek(0);
  };

  const stepNext = useCallback(() => clock.advance(50), [clock]);
  const stepPrev = useCallback(() => clock.advance(-50), [clock]);
  const toggleView = useCallback(() => setViewMode((m) => (m === 'map' ? 'table' : 'map')), []);
  const toggleColorBlind = useCallback(() => setColorBlindSafe((c) => !c), []);
  const toggleHelp = useCallback(() => setIsShortcutsOpen((o) => !o), []);
  const closeOverlays = useCallback(() => {
    setSelectedSpan(null);
    setIsImportOpen(false);
    setIsShortcutsOpen(false);
  }, []);

  useKeyboardShortcuts({
    clock,
    onStepNext: stepNext,
    onStepPrev: stepPrev,
    onToggleView: toggleView,
    onToggleColorBlind: toggleColorBlind,
    onToggleHelp: toggleHelp,
    onEscape: closeOverlays,
  });

  const serverStatus: ServerStatus = !isServer
    ? { tone: 'neutral', label: 'Demo data' }
    : serverList.isError
      ? { tone: 'error', label: 'Server offline' }
      : serverList.isPending
        ? { tone: 'pending', label: 'Connecting…' }
        : { tone: 'ok', label: `Live · ${serverList.data?.total ?? 0} traces` };

  const emptyMessage = !isServer
    ? 'No trace loaded.'
    : serverList.isError
      ? `Cannot reach the server at ${SERVER_URL}.`
      : serverActiveId && serverTrace.isPending
        ? 'Loading trace…'
        : 'No traces on the server yet.';

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      <AppHeader
        source={source}
        onSourceChange={handleSourceChange}
        status={serverStatus}
        traces={isServer ? serverTraces : traces}
        activeTraceId={(isServer ? serverActiveId : activeTraceId) ?? ''}
        onSelectTrace={handleSelectTrace}
        viewMode={viewMode}
        onToggleView={toggleView}
        colorBlindSafe={colorBlindSafe}
        onToggleColorBlind={toggleColorBlind}
        onOpenImport={() => setIsImportOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Main Workspace Body */}
      <div className="flex-1 relative flex overflow-hidden">
        {activeTrace ? (
          <>
            {/* Visual Map or Accessible Table */}
            <main className="flex-1 relative flex flex-col p-4 overflow-hidden">
              {viewMode === 'map' ? (
                <div className="flex-1 relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
                  <RequestCinema
                    trace={activeTrace}
                    clock={clock}
                    colorBlindSafe={colorBlindSafe}
                    className="w-full h-full cursor-crosshair"
                    onSelect={(hit) => {
                      if (hit.type === 'node') {
                        const span = activeTrace.spans.find(
                          (s) => `service:${s.service.toLowerCase()}` === hit.id,
                        );
                        if (span) setSelectedSpan(span);
                      } else if (hit.type === 'train' && hit.metadata?.spanId) {
                        const span = findSpan(activeTrace, asSpanId(String(hit.metadata.spanId)));
                        if (span) setSelectedSpan(span);
                      }
                    }}
                  />
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto">
                  <TableView
                    trace={activeTrace}
                    selectedSpanId={selectedSpan?.spanId}
                    onSelectSpan={(span) => setSelectedSpan(span)}
                  />
                </div>
              )}

              {/* Floating Bottom Player Controls */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-10 pointer-events-auto">
                <PlayerControls
                  trace={activeTrace}
                  clock={clock}
                  onStepNext={stepNext}
                  onStepPrev={stepPrev}
                />
              </div>
            </main>

            {/* Right Docked Inspector */}
            <InspectorPanel span={selectedSpan} onClose={() => setSelectedSpan(null)} />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-4">
            <p className="text-lg">{emptyMessage}</p>
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium text-sm transition-colors"
            >
              {isServer ? 'Send Trace to Server' : 'Import Trace'}
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportTrace={handleImport}
        serverMode={isServer}
        onSendToServer={sendToServer}
      />

      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </div>
  );
}
