import { CodeSpanProcessor } from './span-processor.js';

export interface CinemaConfig {
  serviceName: string;
  /** Not used yet. Point your OTLP exporter at http://localhost:3000/v1/traces. */
  endpoint?: string | undefined;
  sampleCodeAttributes?: boolean | undefined;
}

export function initCinema(config: CinemaConfig): {
  shutdown: () => Promise<void>;
  processor: CodeSpanProcessor;
} {
  const processor = new CodeSpanProcessor(config.sampleCodeAttributes ?? true);

  return {
    processor,
    shutdown: async () => {
      // Clean shutdown hook
    },
  };
}
