import type { Span } from '@request-cinema/trace-model';
import type React from 'react';
import type { FileHistory, GitCommit } from '../server/trace-api.js';
import { SERVER_URL, useSpanHistory } from '../server/trace-queries.js';

export interface CodeLocation {
  file: string | undefined;
  fn: string | undefined;
  line: number | undefined;
}

/** Source location recorded on a span: `span.code` first, then OpenTelemetry `code.*` attributes. */
export function getCodeLocation(span: Span): CodeLocation {
  const attr = span.attributes;
  const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
  const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
  return {
    file: span.code?.file ?? str(attr['code.file.path']),
    fn: span.code?.function ?? str(attr['code.function.name']),
    line: span.code?.line ?? num(attr['code.line.number']),
  };
}

const EMPTY_CLASS = 'text-slate-500 italic';

export function CodeLocationTab({ span }: { span: Span }): React.JSX.Element {
  const { file, fn, line } = getCodeLocation(span);
  if (!file) {
    return (
      <p className={EMPTY_CLASS}>
        No source location was recorded for this span. Instrument the service with
        @request-cinema/sdk-node to capture code locations.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <div>
        <span className="text-slate-500">Source File</span>
        <p className="font-mono text-sky-400 bg-slate-950 p-2 rounded mt-1 break-all">{file}</p>
      </div>
      <div>
        <span className="text-slate-500">Function</span>
        <p className="font-mono text-slate-200 bg-slate-950 p-2 rounded mt-1">{fn ?? span.name}</p>
      </div>
      <div>
        <span className="text-slate-500">Line</span>
        <p className="font-mono text-amber-400 bg-slate-950 p-2 rounded mt-1">
          {line !== undefined ? `Line ${line}` : 'Not recorded'}
        </p>
      </div>
    </div>
  );
}

function CommitList({ commits }: { commits: GitCommit[] }): React.JSX.Element {
  return (
    <ul className="space-y-2">
      {commits.map((c) => (
        <li key={c.hash} className="bg-slate-950 p-2.5 rounded border border-slate-800">
          <div className="flex items-center justify-between font-mono text-slate-400">
            <span>{c.hash}</span>
            <span className="text-slate-500">{c.date.slice(0, 10)}</span>
          </div>
          <p className="text-slate-200 mt-1">{c.message.split('\n')[0]}</p>
          <p className="text-slate-500 text-[11px]">{c.author}</p>
        </li>
      ))}
    </ul>
  );
}

function HistoryBody({ history }: { history: FileHistory }): React.JSX.Element {
  const { blame, log } = history;
  return (
    <div className="space-y-3">
      {blame && (
        <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-1">
          <span className="text-slate-500">
            Blame for line {blame.line} ({blame.commitHash})
          </span>
          <p className="font-mono text-slate-200 break-all">{blame.content}</p>
          <p className="text-slate-500 text-[11px]">
            {blame.author} · {blame.date.slice(0, 10)}
          </p>
        </div>
      )}
      {log.length === 0 ? (
        <p className={EMPTY_CLASS}>
          No commits found for {history.file}. The server's SOURCE_ROOT must be a git repository
          that contains this file.
        </p>
      ) : (
        <CommitList commits={log} />
      )}
    </div>
  );
}

export function GitHistoryTab({ span }: { span: Span }): React.JSX.Element {
  const { file, line } = getCodeLocation(span);
  const history = useSpanHistory(file, line);

  if (!file) {
    return <p className={EMPTY_CLASS}>No source file recorded for this span, so no git history.</p>;
  }
  if (history.isPending) return <p className="text-slate-400">Loading git history…</p>;
  if (history.isError) {
    return (
      <p className={EMPTY_CLASS}>
        Git history comes from the live server at {SERVER_URL}, which could not be reached:{' '}
        {history.error.message}
      </p>
    );
  }
  return <HistoryBody history={history.data} />;
}
