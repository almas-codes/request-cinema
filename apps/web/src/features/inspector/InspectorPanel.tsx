import type { Span } from '@request-cinema/trace-model';
import {
  AlertTriangle,
  CheckCircle,
  Code,
  FileText,
  GitCommit,
  Info,
  Wrench,
  X,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { type InspectorTab, InspectorTabBody } from './InspectorTabBody.js';

export interface InspectorPanelProps {
  span: Span | null;
  onClose: () => void;
}

type Tab = InspectorTab;

export function InspectorPanel({ span, onClose }: InspectorPanelProps): React.JSX.Element | null {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  if (!span) {
    return null;
  }

  return (
    <aside className="w-96 bg-slate-900 border-l border-slate-800 flex flex-col h-full shadow-2xl z-20">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2 overflow-hidden">
          {span.status === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          ) : (
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          <div className="truncate">
            <h2 className="text-sm font-semibold text-white truncate">{span.name}</h2>
            <p className="text-xs text-slate-400 font-mono">{span.service}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
          title="Close Inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 text-xs font-medium text-slate-400 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-2.5 border-b-2 transition-colors flex items-center gap-1 ${
            activeTab === 'overview'
              ? 'border-sky-400 text-sky-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          <Info className="w-3.5 h-3.5" /> Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('attributes')}
          className={`px-3 py-2.5 border-b-2 transition-colors flex items-center gap-1 ${
            activeTab === 'attributes'
              ? 'border-sky-400 text-sky-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" /> Attrs
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('code')}
          className={`px-3 py-2.5 border-b-2 transition-colors flex items-center gap-1 ${
            activeTab === 'code'
              ? 'border-sky-400 text-sky-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          <Code className="w-3.5 h-3.5" /> Code
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-3 py-2.5 border-b-2 transition-colors flex items-center gap-1 ${
            activeTab === 'history'
              ? 'border-sky-400 text-sky-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          <GitCommit className="w-3.5 h-3.5" /> Git
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('repairs')}
          className={`px-3 py-2.5 border-b-2 transition-colors flex items-center gap-1 ${
            activeTab === 'repairs'
              ? 'border-sky-400 text-sky-400'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" /> Repairs ({span.repairs.length})
        </button>
      </div>

      <InspectorTabBody span={span} tab={activeTab} />
    </aside>
  );
}
