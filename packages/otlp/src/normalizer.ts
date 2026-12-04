import {
  type AttrValue,
  type Span,
  type SpanKind,
  type SpanStatus,
  type Trace,
  asSpanId,
  asTraceId,
} from '@request-cinema/trace-model';
import { breakCycles } from './normalizer/cycles.js';
import { fixNegativeDurations } from './normalizer/durations.js';
import { normalizeId } from './normalizer/ids.js';
import { repairOrphans } from './normalizer/orphans.js';
import { mapSemanticConventions } from './normalizer/semconv.js';
import { correctClockSkew } from './normalizer/skew.js';
import { redactAttributes } from './redaction.js';
import type { NormalizerOptions, RawSpan } from './types.js';

export { normalizeId } from './normalizer/ids.js';
export { mapSemanticConventions } from './normalizer/semconv.js';
export { fixNegativeDurations } from './normalizer/durations.js';
export { breakCycles } from './normalizer/cycles.js';
export { repairOrphans } from './normalizer/orphans.js';
export { correctClockSkew } from './normalizer/skew.js';

/**
 * Full normalizer pipeline: takes raw spans and yields a pristine normalized Trace.
 */
export function normalizeTrace(
  rawSpans: RawSpan[],
  traceIdInput: string,
  options: NormalizerOptions = {},
): Trace {
  const normTraceId = normalizeId(traceIdInput);
  const traceId = asTraceId(normTraceId === 'anon-id' ? 'anon-trace-001' : normTraceId);

  // Convert raw spans into initial typed spans
  const initialSpans: Span[] = rawSpans.map((raw, idx) => {
    const normSpanId = normalizeId(raw.spanId);
    const spanId = asSpanId(normSpanId === 'anon-id' ? `anon-span-${idx + 1}` : normSpanId);
    const parentId = raw.parentSpanId ? asSpanId(normalizeId(raw.parentSpanId)) : null;

    let startNs: bigint;
    try {
      startNs = BigInt(raw.startTimeUnixNano);
    } catch {
      startNs = 0n;
    }

    let endNs: bigint;
    try {
      endNs = BigInt(raw.endTimeUnixNano);
    } catch {
      endNs = startNs + 1_000_000n;
    }

    // Convert raw attributes
    const rawAttrs: Record<string, AttrValue> = {};
    if (raw.attributes) {
      if (Array.isArray(raw.attributes)) {
        for (const kv of raw.attributes) {
          if (kv.value.stringValue !== undefined) rawAttrs[kv.key] = kv.value.stringValue;
          else if (kv.value.intValue !== undefined) rawAttrs[kv.key] = Number(kv.value.intValue);
          else if (kv.value.boolValue !== undefined) rawAttrs[kv.key] = kv.value.boolValue;
        }
      } else {
        Object.assign(rawAttrs, raw.attributes);
      }
    }

    const redacted = redactAttributes(mapSemanticConventions(rawAttrs));

    let kind: SpanKind = 'internal';
    const kindStr = String(raw.kind || '').toLowerCase();
    if (kindStr.includes('server') || kindStr === '2') kind = 'server';
    else if (kindStr.includes('client') || kindStr === '3') kind = 'client';
    else if (kindStr.includes('producer') || kindStr === '4') kind = 'producer';
    else if (kindStr.includes('consumer') || kindStr === '5') kind = 'consumer';

    let status: SpanStatus = 'ok';
    const statusCode = String(raw.status?.code || '').toLowerCase();
    if (statusCode === '2' || statusCode.includes('error')) {
      status = 'error';
    }

    return {
      traceId,
      spanId,
      parentId,
      service: raw.serviceName || (rawAttrs['service.name'] as string) || 'unknown-service',
      name: raw.name || 'unnamed-operation',
      kind,
      startNs,
      endNs,
      status,
      attributes: redacted,
      events: [],
      links: [],
      repairs: [],
    };
  });

  // Pipeline passes
  const withDurations = fixNegativeDurations(initialSpans, options.minSpanDurationNs).spans;
  const withoutCycles = breakCycles(withDurations).spans;
  const withoutOrphans = repairOrphans(withoutCycles, traceId, options.syntheticRootServiceName);
  const skewCorrected = correctClockSkew(withoutOrphans.spans).spans;

  let minStartNs = skewCorrected[0]?.startNs ?? 0n;
  let maxEndNs = skewCorrected[0]?.endNs ?? 0n;
  for (const s of skewCorrected) {
    if (s.startNs < minStartNs) minStartNs = s.startNs;
    if (s.endNs > maxEndNs) maxEndNs = s.endNs;
  }

  return {
    traceId,
    spans: skewCorrected,
    rootSpanId: withoutOrphans.rootSpanId,
    startNs: minStartNs,
    endNs: maxEndNs,
  };
}
