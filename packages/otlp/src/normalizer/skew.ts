import type { RepairNote, Span, SpanId } from '@request-cinema/trace-model';

/**
 * Corrects clock skew: a child span cannot start before its parent starts.
 */
export function correctClockSkew(spans: Span[]): { spans: Span[]; skewedCount: number } {
  const spanMap = new Map<SpanId, Span>(spans.map((s) => [s.spanId, s]));
  let skewedCount = 0;
  const result: Span[] = [];

  for (const span of spans) {
    if (span.parentId !== null) {
      const parent = spanMap.get(span.parentId);
      if (parent && span.startNs < parent.startNs) {
        skewedCount++;
        const duration = span.endNs - span.startNs;
        const adjustedStart = parent.startNs;
        const adjustedEnd = adjustedStart + (duration > 0n ? duration : 1_000_000n);

        const note: RepairNote = {
          code: 'CLOCK_SKEW_CORRECTED',
          message: `Child span started at ${span.startNs}, before parent ${parent.spanId} started at ${parent.startNs}. Aligned child to parent start.`,
          originalValue: span.startNs.toString(),
          repairedValue: adjustedStart.toString(),
        };

        result.push({
          ...span,
          startNs: adjustedStart,
          endNs: adjustedEnd,
          repairs: [...span.repairs, note],
        });
        continue;
      }
    }
    result.push(span);
  }

  return { spans: result, skewedCount };
}
