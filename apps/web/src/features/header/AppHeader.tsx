import type { Trace } from '@request-cinema/trace-model';
import { Eye, HelpCircle, Radio, Server, Table, Train, Upload } from 'lucide-react';
import type React from 'react';
import type { TraceSource } from '../server/source-store.js';

export type ServerStatusTone = 'neutral' | 'pending' | 'ok' | 'error';

export interface ServerStatus {
  tone: ServerStatusTone;
  label: string;
}

export interface AppHeaderProps {
  source: TraceSource;
  onSourceChange: (source: TraceSource) => void;
  status: ServerStatus;
  traces: Trace[];
  activeTraceId: string;
  onSelectTrace: (traceId: string) => void;
  viewMode: 'map' | 'table';
  onToggleView: () => void;
  colorBlindSafe: boolean;
  onToggleColorBlind: () => void;
  onOpenImport: () => void;
  onOpenShortcuts: () => void;
}

const STATUS_CLASSES: Record<ServerStatusTone, string> = {
  neutral: 'bg-slate-800/60 border-slate-700 text-slate-300',
  pending: 'bg-amber-950/50 border-amber-800/40 text-amber-300',
  ok: 'bg-emerald-950/50 border-emerald-800/40 text-emerald-400',
  error: 'bg-rose-950/50 border-rose-800/40 text-rose-300',
};

function sourceButtonClass(active: boolean): string {
  return `px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors ${
    active ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
  }`;
}

export function AppHeader({
  source,
  onSourceChange,
  status,
  traces,
  activeTraceId,
  onSelectTrace,
  viewMode,
  onToggleView,
  colorBlindSafe,
  onToggleColorBlind,
  onOpenImport,
  onOpenShortcuts,
}: AppHeaderProps): React.JSX.Element {
  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between z-10">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
          <Train className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
            Request Cinema
            <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-full">
              v0.1.0
            </span>
          </h1>
          <p className="text-[11px] text-slate-400 -mt-0.5">Distributed Trace Metro Map</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Data source toggle: bundled/imported traces or the live server */}
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-950 border border-slate-800 rounded-lg">
          <button
            type="button"
            aria-pressed={source === 'demo'}
            onClick={() => onSourceChange('demo')}
            className={sourceButtonClass(source === 'demo')}
          >
            Demo
          </button>
          <button
            type="button"
            aria-pressed={source === 'server'}
            onClick={() => onSourceChange('server')}
            className={sourceButtonClass(source === 'server')}
          >
            <Server className="w-3 h-3" />
            Live server
          </button>
        </div>

        {/* Trace Selector */}
        <select
          value={activeTraceId}
          onChange={(e) => onSelectTrace(e.target.value)}
          disabled={traces.length === 0}
          className="bg-slate-950 border border-slate-800 text-xs text-slate-200 py-1.5 px-3 rounded-lg font-mono focus:outline-none focus:border-sky-500 max-w-xs"
          aria-label="Select Active Trace"
        >
          {traces.length === 0 && <option value="">No traces</option>}
          {traces.map((t) => (
            <option key={t.traceId} value={t.traceId}>
              {t.spans[0]?.service}: {t.spans[0]?.name} ({t.spans.length} spans)
            </option>
          ))}
        </select>

        <output
          className={`flex items-center gap-1 px-2.5 py-1 border rounded-full text-[11px] font-medium ${STATUS_CLASSES[status.tone]}`}
        >
          <Radio className="w-3 h-3" />
          <span>{status.label}</span>
        </output>
      </div>

      {/* View toggles & actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleView}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
            viewMode === 'table'
              ? 'bg-sky-500 text-slate-950 font-semibold'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
          title="Toggle Accessible Table View (T)"
        >
          <Table className="w-3.5 h-3.5" />
          <span>{viewMode === 'map' ? 'Table View' : 'Metro Map'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleColorBlind}
          className={`p-2 rounded-lg text-xs transition-colors ${
            colorBlindSafe
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
          title="Toggle Color-Blind Safe Palette (C)"
        >
          <Eye className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenImport}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border border-slate-700/50"
        >
          <Upload className="w-3.5 h-3.5 text-sky-400" />
          <span>{source === 'server' ? 'Send to server' : 'Import'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          title="Keyboard Shortcuts (?)"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
