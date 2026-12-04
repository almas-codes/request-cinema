import { type Span, type Trace, asSpanId, asTraceId } from '@request-cinema/trace-model';
import { BASE_TIME, MS } from './time.js';

/**
 * Fan-Out Search Trace:
 * API Query -> 4 Shard queries in parallel -> Merge results
 */
export function fanOutSearchFixture(): Trace {
  const traceId = asTraceId('tr-fanout-search-002');
  const sRoot = asSpanId('sp-search-root');
  const sShard1 = asSpanId('sp-shard-1');
  const sShard2 = asSpanId('sp-shard-2');
  const sShard3 = asSpanId('sp-shard-3');
  const sShard4 = asSpanId('sp-shard-4');
  const sMerge = asSpanId('sp-merge');

  const spans: Span[] = [
    {
      traceId,
      spanId: sRoot,
      parentId: null,
      service: 'search-api',
      name: 'GET /v2/search?q=wireless+headphones',
      kind: 'server',
      startNs: BASE_TIME,
      endNs: BASE_TIME + 120n * MS,
      status: 'ok',
      attributes: { 'search.query': 'wireless headphones', 'search.hits': 42 },
      events: [],
      links: [],
      code: { file: 'src/search.ts', function: 'executeSearch', line: 15 },
      repairs: [],
    },
    {
      traceId,
      spanId: sShard1,
      parentId: sRoot,
      service: 'search-shard-east',
      name: 'QueryIndexShardEast',
      kind: 'client',
      startNs: BASE_TIME + 10n * MS,
      endNs: BASE_TIME + 75n * MS,
      status: 'ok',
      attributes: { 'shard.id': 'east-1', 'shard.docs_scanned': 15000 },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sShard2,
      parentId: sRoot,
      service: 'search-shard-west',
      name: 'QueryIndexShardWest',
      kind: 'client',
      startNs: BASE_TIME + 10n * MS,
      endNs: BASE_TIME + 90n * MS, // Slowest shard
      status: 'ok',
      attributes: { 'shard.id': 'west-1', 'shard.docs_scanned': 22000 },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sShard3,
      parentId: sRoot,
      service: 'search-shard-eu',
      name: 'QueryIndexShardEU',
      kind: 'client',
      startNs: BASE_TIME + 12n * MS,
      endNs: BASE_TIME + 65n * MS,
      status: 'ok',
      attributes: { 'shard.id': 'eu-1' },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sShard4,
      parentId: sRoot,
      service: 'search-shard-apac',
      name: 'QueryIndexShardAPAC',
      kind: 'client',
      startNs: BASE_TIME + 12n * MS,
      endNs: BASE_TIME + 80n * MS,
      status: 'ok',
      attributes: { 'shard.id': 'apac-1' },
      events: [],
      links: [],
      repairs: [],
    },
    {
      traceId,
      spanId: sMerge,
      parentId: sRoot,
      service: 'search-api',
      name: 'RankAndMergeResults',
      kind: 'internal',
      startNs: BASE_TIME + 95n * MS,
      endNs: BASE_TIME + 115n * MS,
      status: 'ok',
      attributes: { 'ranking.algorithm': 'bm25+vector' },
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
    endNs: BASE_TIME + 120n * MS,
  };
}
