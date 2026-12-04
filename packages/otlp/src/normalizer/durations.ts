import type { RepairNote, Span } from '@request-cinema/trace-model';

/**
 * Fixes zero or negative durations where endNs <= startNs.
 */
export function fixNegativeDurations(
  spans: Span[],
  minDurationNs = 1_000_000n, // 1ms default minimum
): { spans: Span[]; fixedCount: number } {
  let fixedCount = 0;
  const result: Span[] = [];

  for (const span of spans) {
    if (span.endNs <= span.startNs) {
      fixedCount++;
      const repairedEndNs = span.startNs + minDurationNs;
      const note: RepairNote = {
        code: 'NEGATIVE_DURATION',
        message: `Span end timestamp (${span.endNs}) was <= start timestamp (${span.startNs}). Adjusted end to +1ms.`,
        originalValue: span.endNs.toString(),
        repairedValue: repairedEndNs.toString(),
      };
      result.push({
        ...span,
        endNs: repairedEndNs,
        repairs: [...span.repairs, note],
      });
    } else {
      result.push(span);
    }
  }

  return { spans: result, fixedCount };
}
