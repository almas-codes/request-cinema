import type { RepairNote, Span, SpanId } from '@request-cinema/trace-model';

/**
 * Breaks parent-child cycles in the span graph by severing the cyclic link.
 */
export function breakCycles(spans: Span[]): { spans: Span[]; repairedCycles: number } {
  const spanMap = new Map<SpanId, Span>(spans.map((s) => [s.spanId, s]));
  let repairedCycles = 0;
  const result: Span[] = [];

  for (const span of spans) {
    let hasCycle = false;
    let currParentId = span.parentId;
    const visited = new Set<SpanId>([span.spanId]);

    while (currParentId !== null) {
      if (visited.has(currParentId)) {
        hasCycle = true;
        break;
      }
      visited.add(currParentId);
      const parent = spanMap.get(currParentId);
      currParentId = parent ? parent.parentId : null;
    }

    if (hasCycle) {
      repairedCycles++;
      const note: RepairNote = {
        code: 'CYCLE_BROKEN',
        message: `Cyclic ancestry detected for span ${span.spanId}. Severed parent link to root.`,
        originalValue: span.parentId,
        repairedValue: null,
      };
      result.push({
        ...span,
        parentId: null,
        repairs: [...span.repairs, note],
      });
    } else {
      result.push(span);
    }
  }

  return { spans: result, repairedCycles };
}
