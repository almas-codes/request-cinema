import { decodeOtlpJson } from '@request-cinema/otlp';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSourceStore } from './source-store.js';
import { ApiError, type TraceApi, createTraceApi } from './trace-api.js';

/** Base URL of the Request Cinema server. Override with `VITE_API_URL` at build time. */
export const SERVER_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const serverApi = createTraceApi(SERVER_URL);

const TRACES_KEY = ['traces'] as const;

export function traceListQuery(api: TraceApi) {
  return queryOptions({
    queryKey: [...TRACES_KEY, 'list'] as const,
    queryFn: () => api.listTraces(),
  });
}

export function traceDetailQuery(api: TraceApi, traceId: string) {
  return queryOptions({
    queryKey: [...TRACES_KEY, 'detail', traceId] as const,
    queryFn: () => api.getTrace(traceId),
    // Ingest is asynchronous on the server, so a freshly sent trace may 404 for a moment.
    retry: (failureCount, error) =>
      error instanceof ApiError && error.status === 404 && failureCount < 5,
  });
}

/** Lists traces stored on the server. Polls while enabled so new ingests appear. */
export function useServerTraceList(enabled: boolean) {
  return useQuery({ ...traceListQuery(serverApi), enabled, refetchInterval: 2000 });
}

/** Loads one trace from the server by id. */
export function useServerTrace(traceId: string | null) {
  return useQuery({
    ...traceDetailQuery(serverApi, traceId ?? ''),
    enabled: traceId !== null,
  });
}

/** Sends an OTLP/JSON payload to `POST /v1/traces` and refreshes the trace list. */
export function useIngestOtlp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rawJson: string) => serverApi.ingestOtlp(rawJson),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRACES_KEY }),
  });
}

/**
 * Returns a function that validates an OTLP/JSON file locally, uploads it to the server,
 * and selects the first trace it contains. Throws if the payload is malformed.
 */
export function useSendTraceToServer() {
  const ingest = useIngestOtlp();
  const selectServerTrace = useSourceStore((s) => s.selectServerTrace);

  return async (rawJson: string): Promise<void> => {
    const { traceIds } = decodeOtlpJson(rawJson);
    await ingest.mutateAsync(rawJson);
    const firstTraceId = traceIds[0];
    if (firstTraceId) selectServerTrace(firstTraceId);
  };
}

/** Git log and blame for a source file, from `GET /api/history`. Disabled without a file. */
export function useSpanHistory(file: string | undefined, line: number | undefined) {
  return useQuery({
    queryKey: ['history', file, line ?? null] as const,
    queryFn: () => serverApi.getHistory(file ?? '', line),
    enabled: file !== undefined,
    retry: false,
  });
}
