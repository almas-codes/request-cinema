import { type Span, durationMs } from '@request-cinema/trace-model';
import { Shield } from 'lucide-react';
import type React from 'react';
import { CodeLocationTab, GitHistoryTab } from './SourceTabs.js';

export type InspectorTab = 'overview' | 'attributes' | 'events' | 'code' | 'history' | 'repairs';

export interface InspectorTabBodyProps {
  span: Span;
  tab: InspectorTab;
}

/** Body of each inspector tab. The panel shell (header and tab bar) lives in InspectorPanel. */
export function InspectorTabBody({ span, tab }: InspectorTabBodyProps): React.JSX.Element {
  const duration = durationMs(span);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
      {tab === 'overview' && (
        <div className="space-y-3">
          <div>
            <span className="text-slate-500 font-medium">Span ID</span>
            <p className="font-mono text-slate-200 bg-slate-950 p-2 rounded mt-1 select-all">
              {span.spanId}
            </p>
          </div>
          <div>
            <span className="text-slate-500 font-medium">Duration</span>
            <p className="font-mono text-slate-200 bg-slate-950 p-2 rounded mt-1">
              {duration.toFixed(2)} ms
            </p>
          </div>
          <div>
            <span className="text-slate-500 font-medium">Span Kind</span>
            <p className="font-mono uppercase text-sky-400 bg-slate-950 p-2 rounded mt-1">
              {span.kind}
            </p>
          </div>
          <div>
            <span className="text-slate-500 font-medium">Status</span>
            <p
              className={`font-mono uppercase p-2 rounded mt-1 ${
                span.status === 'error'
                  ? 'text-rose-400 bg-rose-950/40 border border-rose-900/50'
                  : 'text-emerald-400 bg-slate-950'
              }`}
            >
              {span.status}
            </p>
          </div>
        </div>
      )}

      {tab === 'attributes' && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-slate-400 mb-2">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>Attributes redacted before display</span>
          </div>
          {Object.keys(span.attributes).length === 0 ? (
            <p className="text-slate-500 italic">No attributes recorded</p>
          ) : (
            <div className="divide-y divide-slate-800 bg-slate-950 rounded border border-slate-800">
              {Object.entries(span.attributes).map(([k, v]) => (
                <div key={k} className="p-2 space-y-0.5">
                  <span className="text-slate-400 font-mono">{k}</span>
                  <p className="text-slate-200 font-mono break-all">{String(v)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'code' && <CodeLocationTab span={span} />}

      {tab === 'history' && <GitHistoryTab span={span} />}

      {tab === 'repairs' && (
        <div className="space-y-2">
          {span.repairs.length === 0 ? (
            <p className="text-slate-500 italic">No normalizations required for this span.</p>
          ) : (
            span.repairs.map((r) => (
              <div
                key={`${r.code}-${r.message.slice(0, 20)}`}
                className="bg-slate-950 p-2.5 rounded border border-slate-800 space-y-1"
              >
                <span className="font-mono text-amber-400 text-[10px] bg-amber-950/40 px-1.5 py-0.5 rounded">
                  {r.code}
                </span>
                <p className="text-slate-300 text-[11px] mt-1">{r.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
