# request-cinema: trace and inspect requests in a TypeScript monorepo

Request Cinema is an open-source OpenTelemetry trace viewer. It draws each distributed trace as an animated metro map: services and databases become stations, and each span becomes a train you can play, pause, scrub and slow down. It is built with TypeScript, React, Vite, Hono and pnpm/Turborepo workspaces, and it reads standard OTLP/HTTP JSON.

[![CI](https://github.com/almas-codes/request-cinema/actions/workflows/ci.yml/badge.svg)](https://github.com/almas-codes/request-cinema/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node 22.14](https://img.shields.io/badge/node-22.14-brightgreen.svg)](.nvmrc)

![Request Cinema showing a checkout trace as a metro map](docs/screenshot-metro-map.png)

---

## Features

- **Metro-map trace view.** The services, databases and queues a request touched become a generated map. Spans animate as trains along it.
- **Playback controls.** Play, pause, step, scrub along the timeline and change speed (0.5x to 4x).
- **Accessible table view.** Every span is also listed in a table with an Inspect action.
- **Span inspector.** Shows span details, attributes (redacted before display), repair notes, the recorded code location, and Git log and blame for that file.
- **Built-in demo traces and local import.** Four demo traces are bundled. You can also import an OTLP/HTTP JSON file in the browser.
- **OTLP/HTTP JSON ingest server.** `POST /v1/traces` accepts OTLP JSON from any OpenTelemetry SDK or collector that exports JSON.
- **Trace normalization.** Orphan spans, cycles, negative durations and clock skew are repaired, and each repair is recorded on the span.
- **Redaction before storage.** Sensitive attribute keys and values are masked before traces are stored or sent to the UI.
- **REST API.** `GET /api/traces`, `GET /api/traces/:id`, `GET /api/graph`, `GET /api/stats/:opKey` and `GET /api/history` (Git).
- **Live server mode in the web app.** List traces from the server, load one, and send a new OTLP JSON file to it.
- **Operational endpoints.** `/healthz`, `/readyz` and a Prometheus `/metrics` endpoint.
- **Node helper.** `@request-cinema/sdk-node` records the call-site file and line on spans.

---

## Why it exists

Waterfall charts and raw span lists make it hard to see which service in a request path is slow or failing. A metro map shows the same data as a route, so you can see which station a request reached, in what order, and where it stopped. Request Cinema is a learning and debugging tool for distributed traces. It is not a hosted observability product.

---

## Quick start

You need Node.js 22.14 (see [`.nvmrc`](.nvmrc)) and pnpm 9.15.

```powershell
pnpm install --frozen-lockfile
pnpm --filter @request-cinema/web dev
```

Open <http://localhost:5173>. The demo traces work without a server.

To send live traces, start the server in a second terminal:

```powershell
pnpm --filter @request-cinema/server dev
```

The server listens on <http://localhost:3000>. Send the bundled Node sample:

```powershell
curl.exe -X POST http://localhost:3000/v1/traces -H "Content-Type: application/json" --data-binary "@examples/trace-fixtures/node-express-otlp.json"
```

Then choose **Live server** in the web app header. The trace list refreshes every two seconds.

For the server, set `STORAGE_TYPE=memory` to keep traces in memory. The default is SQLite at `SQLITE_PATH`, which is `:memory:` unless you set a file path. See [`apps/server/src/config/env.ts`](apps/server/src/config/env.ts) for all settings.

To send traces from your own service, point an OpenTelemetry exporter at `http://localhost:3000/v1/traces`. See the [instrumentation guide](docs/instrumentation-guide.md).

---

## Architecture

The packages, dependency rules and data flow are described in [ARCHITECTURE.md](ARCHITECTURE.md). Design decisions are recorded in [docs/adr](docs/adr). The [getting started guide](docs/getting-started.md) covers the same setup in more detail.

---

## Development

```powershell
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` runs Biome lint, dependency boundary checks, `tsc --build`, all Vitest suites and the production build. [CONTRIBUTING.md](CONTRIBUTING.md) describes the commit format and the changeset workflow. [AGENTS.md](AGENTS.md) lists the commands and conventions for contributors and AI coding agents.

The web app's live-mode tests start the real server process and drive the web request layer against it:

```powershell
pnpm --filter @request-cinema/web test
```

---

## FAQ

**Does Request Cinema accept OTLP protobuf?**
No. The ingest endpoint accepts OTLP/HTTP JSON only. Configure your exporter for JSON, or convert the payload before sending it.

**Can I try it without running a server?**
Yes. The web app loads four demo traces. You can also import an OTLP JSON file in the browser, and nothing is sent to a server.

**Which OpenTelemetry SDKs have been tested?**
The repository includes sample OTLP JSON payloads recorded from Node.js, Go and .NET in [`examples/trace-fixtures`](examples/trace-fixtures). Any SDK or collector that exports OTLP/HTTP JSON should work, but Java and Python payloads are not in the test set.

**How do I see the source code for a span?**
Spans need `code.file.path` and `code.line.number` attributes. `@request-cinema/sdk-node` adds them for Node.js. The inspector's Git tab shows history for the file only in live server mode, and only when the server's `SOURCE_ROOT` is a Git repository that contains the file.

**Are secrets stored in traces?**
Attributes with sensitive keys or values, such as passwords, tokens, API keys and emails, are masked by the redaction step before storage and before the UI receives them. See [`packages/otlp/src/redaction.ts`](packages/otlp/src/redaction.ts) and the [threat model](docs/threat-model.md). The redaction is pattern-based, so it is not a guarantee.

**Does the server persist traces?**
By default, no. `STORAGE_TYPE=sqlite` with `SQLITE_PATH=:memory:` keeps traces only while the process runs. Set `SQLITE_PATH` to a file path to keep them on disk.

**Is it ready for production?**
No. It has no authentication, CORS allows any origin by default, and the ingest queue drops the oldest traces when full. Treat it as a development tool.

---

## Roadmap

- OTLP protobuf ingest.
- Live updates in the web app over the existing `/api/stream` SSE endpoint, instead of polling.
- Zipkin and Jaeger import.
- A WebGL renderer. The current renderer uses the 2D canvas API.
- Rate limiting and authentication for the server.
- Published Docker image.

The full status of each build phase is in [docs/PROGRESS.md](docs/PROGRESS.md).

---

## License

Request Cinema is released under the [MIT License](LICENSE).
