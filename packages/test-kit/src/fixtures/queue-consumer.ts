import { type Span, type Trace, asSpanId, asTraceId } from '@request-cinema/trace-model';
import { BASE_TIME, MS } from './time.js';

/**
 * Queue Consumer Trace:
 * Asynchronous job processing decoupled from the web thread.
 */
export function queueConsumerFixture(): Trace {
  const traceId = asTraceId('tr-queue-consumer-004');
  const sRoot = asSpanId('sp-consume-message');
  const sS3 = asSpanId('sp-s3-upload');

  const spans: Span[] = [
    {
      traceId,
      spanId: sRoot,
      parentId: null,
      service: 'image-transcoder',
      name: 'CONSUME video.upload.jobs',
      kind: 'consumer',
      startNs: BASE_TIME,
      endNs: BASE_TIME + 450n * MS,
      status: 'ok',
      attributes: { 'media.codec': 'h264', 'media.duration_sec': 120 },
      events: [],
      links: [],
      code: { file: 'workers/transcoder.py', function: 'process_video', line: 99 },
      repairs: [],
    },
    {
      traceId,
      spanId: sS3,
      parentId: sRoot,
      service: 'aws-s3',
      name: 'S3 PutObject output.mp4',
      kind: 'client',
      startNs: BASE_TIME + 350n * MS,
      endNs: BASE_TIME + 440n * MS,
      status: 'ok',
      attributes: { 's3.bucket': 'assets-production', 's3.key': 'thumbnails/output.mp4' },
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
    endNs: BASE_TIME + 450n * MS,
  };
}
