import {
  type RepairNote,
  type Span,
  type SpanId,
  type TraceId,
  asSpanId,
} from '@request-cinema/trace-model';

/**
 * Repairs orphan spans whose parentId does not exist within the trace.
 * Reparents them to the legitimate root, or creates a synthetic root if none exists.
 */
export function repairOrphans(
  spans: Span[],
  traceId: TraceId,
  syntheticServiceName = 'synthetic-root',
): { spans: Span[]; rootSpanId: SpanId; repairedOrphans: number } {
  if (spans.length === 0) {
    const synId = asSpanId('syn-root-000');
    return { spans: [], rootSpanId: synId, repairedOrphans: 0 };
  }

  const spanIds = new Set<SpanId>(spans.map((s) => s.spanId));
  let root = spans.find((s) => s.parentId === null) ?? null;
  let repairedOrphans = 0;

  // If no root exists at all, create a synthetic root
  let updatedSpans = [...spans];
  if (!root) {
    let earliest = spans[0]?.startNs ?? 0n;
    let latest = spans[0]?.endNs ?? 0n;
    for (const s of spans) {
      if (s.startNs < earliest) earliest = s.startNs;
      if (s.endNs > latest) latest = s.endNs;
    }

    const syntheticRootId = asSpanId(`syn-${traceId.slice(0, 8)}`);
    const syntheticRoot: Span = {
      traceId,
      spanId: syntheticRootId,
      parentId: null,
      service: syntheticServiceName,
      name: '[Synthetic Root]',
      kind: 'server',
      startNs: earliest,
      endNs: latest > earliest ? latest : earliest + 1_000_000n,
      status: 'ok',
      attributes: { 'cinema.repair': 'synthetic_root_created' },
      events: [],
      links: [],
      repairs: [
        {
          code: 'SYNTHETIC_ROOT',
          message: 'Trace contained no root span; generated synthetic root envelope.',
        },
      ],
    };

    root = syntheticRoot;
    updatedSpans = [syntheticRoot, ...updatedSpans];
  }

  const finalSpans: Span[] = [];
  for (const span of updatedSpans) {
    if (span.parentId !== null && !spanIds.has(span.parentId) && span.spanId !== root.spanId) {
      repairedOrphans++;
      const note: RepairNote = {
        code: 'ORPHAN_REPAIRED',
        message: `Parent span ${span.parentId} missing from trace. Re-parented to root ${root.spanId}.`,
        originalValue: span.parentId,
        repairedValue: root.spanId,
      };
      finalSpans.push({
        ...span,
        parentId: root.spanId,
        repairs: [...span.repairs, note],
      });
    } else {
      finalSpans.push(span);
    }
  }

  return { spans: finalSpans, rootSpanId: root.spanId, repairedOrphans };
}
