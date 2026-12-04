import { type Span, type Trace, asSpanId, asTraceId } from '@request-cinema/trace-model';
import { BASE_TIME, MS } from './time.js';

/**
 * Retry Storm Fixture:
 * Service encounters downstream network failure and executes 3 exponential backoff retries.
 */
export function retryStormFixture(): Trace {
  const traceId = asTraceId('tr-retry-storm-003');
  const sRoot = asSpanId('sp-sync-root');
  const sAttempt1 = asSpanId('sp-attempt-1');
  const sAttempt2 = asSpanId('sp-attempt-2');
  const sAttempt3 = asSpanId('sp-attempt-3');

  const spans: Span[] = [
    {
      traceId,
      spanId: sRoot,
      parentId: null,
      service: 'inventory-service',
      name: 'ReserveStock',
      kind: 'server',
      startNs: BASE_TIME,
      endNs: BASE_TIME + 500n * MS,
      status: 'error',
      attributes: { 'error.type': 'MaxRetriesExceeded', 'retry.count': 3 },
      events: [{ name: 'retry_exhausted', timeNs: BASE_TIME + 490n * MS }],
      links: [],
      code: { file: 'src/inventory/stock.ts', function: 'reserve', line: 55 },
      repairs: [],
    },
    {
      traceId,
      spanId: sAttempt1,
      parentId: sRoot,
      service: 'postgres-db',
      name: 'UPDATE inventory (Attempt 1)',
      kind: 'client',
      startNs: BASE_TIME + 10n * MS,
      endNs: BASE_TIME + 110n * MS,
      status: 'error',
      attributes: { 'db.statement': 'UPDATE stock WHERE sku = $1', error: 'ConnectionTimeout' },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sAttempt2,
      parentId: sRoot,
      service: 'postgres-db',
      name: 'UPDATE inventory (Attempt 2)',
      kind: 'client',
      startNs: BASE_TIME + 160n * MS,
      endNs: BASE_TIME + 260n * MS,
      status: 'error',
      attributes: { 'db.statement': 'UPDATE stock WHERE sku = $1', error: 'ConnectionTimeout' },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sAttempt3,
      parentId: sRoot,
      service: 'postgres-db',
      name: 'UPDATE inventory (Attempt 3)',
      kind: 'client',
      startNs: BASE_TIME + 360n * MS,
      endNs: BASE_TIME + 460n * MS,
      status: 'error',
      attributes: { 'db.statement': 'UPDATE stock WHERE sku = $1', error: 'ConnectionRefused' },
      events: [],
      links: [],
      repairs: [],
    },
  ];

  return {
    traceId,
    spans,
    rootSpanId: sRoot,
    startNs: BASE_TIME,
    endNs: BASE_TIME + 500n * MS,
  };
}
