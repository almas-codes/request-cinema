import type { AttrValue } from '@request-cinema/trace-model';

/**
 * Maps legacy OpenTelemetry semantic conventions to current standards.
 */
export function mapSemanticConventions(
  attributes: Record<string, AttrValue>,
): Record<string, AttrValue> {
  const mapped: Record<string, AttrValue> = { ...attributes };

  // HTTP attributes
  if (
    mapped['http.status_code'] !== undefined &&
    mapped['http.response.status_code'] === undefined
  ) {
    mapped['http.response.status_code'] = mapped['http.status_code'];
  }
  if (mapped['http.method'] !== undefined && mapped['http.request.method'] === undefined) {
    mapped['http.request.method'] = mapped['http.method'];
  }
  if (mapped['http.url'] !== undefined && mapped['url.full'] === undefined) {
    mapped['url.full'] = mapped['http.url'];
  }

  // Code attributes
  if (mapped['code.filepath'] !== undefined && mapped['code.file.path'] === undefined) {
    mapped['code.file.path'] = mapped['code.filepath'];
  }
  if (mapped['code.function'] !== undefined && mapped['code.function.name'] === undefined) {
    mapped['code.function.name'] = mapped['code.function'];
  }
  if (mapped['code.lineno'] !== undefined && mapped['code.line.number'] === undefined) {
    mapped['code.line.number'] = mapped['code.lineno'];
  }

  return mapped;
}
