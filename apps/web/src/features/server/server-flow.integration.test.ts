import { type ChildProcess, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeOtlpJson } from '@request-cinema/otlp';
import { QueryClient } from '@tanstack/react-query';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, createTraceApi } from './trace-api.js';
import { traceDetailQuery, traceListQuery } from './trace-queries.js';

// Integration test: boots the real apps/server process over HTTP, then drives the web app's
// request layer (typed API client + TanStack Query options) against it.

const serverDir = fileURLToPath(new URL('../../../../server/', import.meta.url));
const fixturePath = fileURLToPath(
  new URL('../../../../../examples/trace-fixtures/node-express-otlp.json', import.meta.url),
);

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

function startServer(port: number): Promise<ChildProcess> {
  // Run the server's entry point with its own tsx loader, so no extra dependency is needed.
  const tsxCli = createRequire(join(serverDir, 'package.json')).resolve('tsx/cli');
  const child = spawn(process.execPath, [tsxCli, 'src/main.ts'], {
    cwd: serverDir,
    env: {
      ...process.env,
      NODE_ENV: 'production', // vitest sets NODE_ENV=test, which skips starting the server
      PORT: String(port),
      STORAGE_TYPE: 'memory',
      CORS_ORIGIN: '*',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return new Promise((resolve, reject) => {
    let stderr = '';
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.once('exit', (code) => reject(new Error(`server exited with ${code}: ${stderr}`)));
    child.stdout?.on('data', (chunk: Buffer) => {
      if (chunk.toString().includes('running at')) resolve(child);
    });
  });
}

describe('web app ↔ server request flow', () => {
  let server: ChildProcess;
  let api: ReturnType<typeof createTraceApi>;
  let queryClient: QueryClient;

  beforeAll(async () => {
    const port = await findFreePort();
    server = await startServer(port);
    api = createTraceApi(`http://localhost:${port}`);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  }, 60_000);

  afterAll(() => {
    server?.kill();
  });

  it('uploads an OTLP payload, lists it, and loads it by id with bigint timestamps', async () => {
    const payload = readFileSync(fixturePath, 'utf8');
    const { traceIds } = decodeOtlpJson(payload);
    const traceId = traceIds[0];
    expect(traceId).toBeDefined();

    const ack = await api.ingestOtlp(payload);
    expect(ack.status).toBe('ok');
    expect(ack.ingested).toBeGreaterThan(0);

    // Ingest is queued on the server, so poll the list until the trace is stored.
    const listed = await vi.waitFor(
      async () => {
        const page = await queryClient.fetchQuery(traceListQuery(api));
        const found = page.traces.find((t) => t.traceId === traceId);
        expect(found).toBeDefined();
        return found;
      },
      { timeout: 10_000, interval: 50 },
    );

    const trace = await queryClient.fetchQuery(traceDetailQuery(api, String(traceId)));
    expect(typeof trace.startNs).toBe('bigint');
    expect(trace.endNs).toBeGreaterThanOrEqual(trace.startNs);
    expect(trace.spans.length).toBeGreaterThan(0);
    expect(trace.spans.every((s) => typeof s.startNs === 'bigint')).toBe(true);
    expect(trace.spans.length).toBe(listed?.spans.length);
  });

  it('reports a missing trace as a typed 404 ApiError', async () => {
    const error = await api.getTrace('0'.repeat(32)).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
  });

  it('rejects a malformed payload with HTTP 400', async () => {
    await expect(api.ingestOtlp('not json')).rejects.toMatchObject({ status: 400 });
  });
});
