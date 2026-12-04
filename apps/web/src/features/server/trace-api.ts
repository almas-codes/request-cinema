import {
  type Span,
  type SpanEvent,
  type Trace,
  asSpanId,
  asTraceId,
} from '@request-cinema/trace-model';

/** HTTP error from the Request Cinema server, carrying the status code. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface TraceListPage {
  traces: Trace[];
  total: number;
}

export interface IngestAck {
  status: string;
  ingested: number;
}

export interface GitCommit {
  hash: string;
  author: string;
  message: string;
  date: string;
  relativeTime: string;
}

export interface GitBlame {
  line: number;
  commitHash: string;
  author: string;
  date: string;
  content: string;
}

export interface FileHistory {
  file: string;
  log: GitCommit[];
  blame: GitBlame | null;
}

export interface TraceApi {
  listTraces(limit?: number): Promise<TraceListPage>;
  getTrace(traceId: string): Promise<Trace>;
  ingestOtlp(rawJson: string): Promise<IngestAck>;
  getHistory(file: string, line?: number): Promise<FileHistory>;
}

type JsonObject = Record<string, unknown>;

const NANOS_PATTERN = /^-?\d+n?$/;

function asObject(value: unknown, label: string): JsonObject {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as JsonObject;
  }
  throw new Error(`Expected ${label} to be an object`);
}

/** The server sends bigint nanoseconds as decimal strings (REST) or `123n` (SSE). */
function toNanos(value: unknown, field: string): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number' && Number.isSafeInteger(value)) return BigInt(value);
  if (typeof value === 'string' && NANOS_PATTERN.test(value)) {
    return BigInt(value.replace(/n$/, ''));
  }
  throw new Error(`Invalid nanosecond value for ${field}`);
}

function optionalId(value: unknown, make: (id: string) => string): string | null {
  return value === null || value === undefined ? null : make(String(value));
}

function reviveEvent(raw: JsonObject): SpanEvent {
  return { ...(raw as unknown as SpanEvent), timeNs: toNanos(raw.timeNs, 'event.timeNs') };
}

function reviveSpan(raw: JsonObject): Span {
  const events = Array.isArray(raw.events) ? raw.events : [];
  return {
    ...(raw as unknown as Span),
    traceId: asTraceId(String(raw.traceId)),
    spanId: asSpanId(String(raw.spanId)),
    parentId: optionalId(raw.parentId, asSpanId) as Span['parentId'],
    startNs: toNanos(raw.startNs, 'span.startNs'),
    endNs: toNanos(raw.endNs, 'span.endNs'),
    events: events.map((event) => reviveEvent(asObject(event, 'span event'))),
  };
}

/** Converts a trace as sent over JSON (bigints as strings) back into a `Trace`. */
export function reviveTrace(raw: unknown): Trace {
  const json = asObject(raw, 'trace');
  if (!Array.isArray(json.spans)) throw new Error('Expected trace.spans to be an array');
  return {
    traceId: asTraceId(String(json.traceId)),
    spans: json.spans.map((span) => reviveSpan(asObject(span, 'span'))),
    rootSpanId: optionalId(json.rootSpanId, asSpanId) as Trace['rootSpanId'],
    startNs: toNanos(json.startNs, 'trace.startNs'),
    endNs: toNanos(json.endNs, 'trace.endNs'),
  };
}

/** Typed client for the Request Cinema REST API. `fetchFn` is injectable for tests. */
export function createTraceApi(baseUrl: string, fetchFn: typeof fetch = fetch): TraceApi {
  const root = baseUrl.replace(/\/+$/, '');

  async function request(path: string, init?: RequestInit): Promise<unknown> {
    const method = init?.method ?? 'GET';
    const res = await fetchFn(`${root}${path}`, init);
    if (!res.ok) {
      throw new ApiError(res.status, `${method} ${path} failed with HTTP ${res.status}`);
    }
    return res.json();
  }

  return {
    async listTraces(limit = 50) {
      const body = asObject(await request(`/api/traces?limit=${limit}`), 'trace list');
      if (!Array.isArray(body.traces)) throw new Error('Expected traces to be an array');
      return { traces: body.traces.map(reviveTrace), total: Number(body.total) };
    },

    async getTrace(traceId) {
      return reviveTrace(await request(`/api/traces/${encodeURIComponent(traceId)}`));
    },

    async ingestOtlp(rawJson) {
      const body = asObject(
        await request('/v1/traces', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: rawJson,
        }),
        'ingest response',
      );
      return { status: String(body.status), ingested: Number(body.ingested) };
    },

    async getHistory(file, line) {
      const params = new URLSearchParams({ file });
      if (line !== undefined) params.set('line', String(line));
      const body = asObject(await request(`/api/history?${params}`), 'history response');
      if (!Array.isArray(body.log)) throw new Error('Expected history.log to be an array');
      return {
        file: String(body.file),
        log: body.log as GitCommit[],
        blame: (body.blame ?? null) as GitBlame | null,
      };
    },
  };
}
