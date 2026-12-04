import { create } from 'zustand';

export type TraceSource = 'demo' | 'server';

export interface SourceState {
  /** `demo` shows bundled and imported traces; `server` reads from the Request Cinema server. */
  source: TraceSource;
  /** Trace picked in server mode. `null` means "the newest trace on the server". */
  serverTraceId: string | null;
  setSource: (source: TraceSource) => void;
  selectServerTrace: (traceId: string | null) => void;
}

export const useSourceStore = create<SourceState>()((set) => ({
  source: 'demo',
  serverTraceId: null,
  setSource: (source) => set({ source }),
  selectServerTrace: (serverTraceId) => set({ serverTraceId }),
}));
