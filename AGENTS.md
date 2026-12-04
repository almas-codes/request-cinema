# AGENTS.md

Request Cinema animates OpenTelemetry traces as trains moving across an auto-generated metro map of the services, datastores and queues a request touched. It replaces waterfall and Gantt views with a player you can play, pause, scrub and slow down, and it links spans to source code and git history. It runs browser-only (drop in an OTLP JSON file) or with a Hono server that ingests OTLP, stores traces and streams them live over SSE.

Read [`ARCHITECTURE.md`](ARCHITECTURE.md) for the package layout and invariants, and `docs/adr/` for the reasons behind them. `docs/MASTER_SPEC.md` is the original build spec. It describes the intended design, and some of it is not built yet (no elkjs or Web Worker layout, and no OTLP protobuf decoding). The code is the source of truth.

## Stack
- Node 22.14 (`.nvmrc`; `node:sqlite` needs ≥ 22.13), pnpm 9.15 workspaces, Turborepo 2, TypeScript 5.7 strict, ESM only.
- Zod 3, Vitest 3 + fast-check, Biome 1.9, dependency-cruiser 16, Changesets, commitlint (Conventional Commits).
- Web: React 19, Vite 6, Tailwind 3, PixiJS 8, lucide-react. Server: Hono 4 on `@hono/node-server`, `node:sqlite`.
- Other packages: ts-morph and simple-git (source-resolver), rbush (engine picking), OpenTelemetry SDK 0.57 / 1.30 (sdk-node). Docs site: Astro 5 + Starlight.

## Repo map
| Path | Responsibility |
| --- | --- |
| `packages/trace-model` | Leaf: branded `TraceId`/`SpanId`, `Trace`/`Span` types, Zod schemas, helpers (`durationMs`, `criticalPath`, ...) |
| `packages/otlp` | `decodeOtlpJson`, `normalizeTrace` (semconv mapping, redaction, orphan/cycle/skew/negative-duration repair) |
| `packages/cinema-engine` | Pure core: `buildSceneGraph`, `layoutMetroGraph`, `timeline`, clocks, heat, picking, camera, `EngineRng`, `Renderer` interface |
| `packages/cinema-renderer-pixi` | `PixiRenderer implements Renderer` |
| `packages/cinema-react` | `<RequestCinema />`, `useClock`, `useSceneState` |
| `packages/store` | `StorageAdapter` interface, `MemoryStore`, `SqliteStore` |
| `packages/source-resolver` | `resolveSpanToCode`, `isSafePath` root guard, `GitService` (log and blame) |
| `packages/sdk-node` | `initCinema`, `CodeSpanProcessor` (captures the code location) |
| `packages/test-kit` | Seeded generator, fixtures (`shopCheckoutFixture`, ...), fake clock, RNG, fast-check arbitraries. Private package |
| `packages/config` | Shared tsconfig presets (`base`, `library`, `node`, `react`) |
| `apps/server` | Hono API: OTLP ingest, REST, SSE, `/metrics`, `/healthz`, `/readyz` |
| `apps/web` | Vite SPA: player, inspector, import, table view, shortcuts (`src/features/*`) |
| `apps/docs` | Astro Starlight site |
| `examples/` | `trace-fixtures/*.json` (Node, Go, .NET OTLP samples), `shop-microservices` compose demo |

Dependency direction: everything depends on `trace-model`, and `trace-model` depends on nothing internal. `otlp`, `cinema-engine`, `store`, `source-resolver`, `sdk-node` and `test-kit` depend only on `trace-model`. Then `cinema-engine` → `cinema-renderer-pixi` → `cinema-react` → `apps/web`. `apps/server` uses `otlp`, `cinema-engine`, `store` and `source-resolver`. `apps/web` also imports `test-kit` at runtime for its demo scenarios, and `otlp` for file import. The README diagram's `otlp → cinema-engine` edge does not exist in the code. `.dependency-cruiser.cjs` enforces engine isolation, `trace-model` purity, no circular imports, and no deep imports into another package's `src/`.

## Commands (run from the repo root)
- `pnpm install --frozen-lockfile`: install, as CI does.
- `pnpm verify`: runs lint, boundaries, typecheck, test and build in that order. Run it before finishing.
- `pnpm lint` / `pnpm lint:fix`: Biome check, or check and write fixes (format + lint).
- `pnpm check:boundaries`: dependency-cruiser over `packages/`.
- `pnpm typecheck`: `tsc --build` over the root project references.
- `pnpm test`: runs every package through the Vitest workspace. `pnpm test:coverage` adds the coverage thresholds that CI uses (lines 80 / branches 70 / functions 75 / statements 80). Known issue: `otlp/src/property.test.ts` can exceed Vitest's default 5 s timeout when the whole suite runs on a loaded machine. On its own it takes about 2 s.
- `pnpm vitest run packages/otlp`: run one package's tests. `pnpm --filter @request-cinema/<name> test` also works.
- `pnpm --filter @request-cinema/web test`: web tests, including `src/features/server/server-flow.integration.test.ts`, which starts apps/server with tsx on a free port and drives the web request layer against it.
- `pnpm build`: `turbo run build` (`tsc --build` per package, `vite build` for web, `astro build` for docs).
- `pnpm --filter @request-cinema/web dev` serves the browser-only player on :5173. `pnpm --filter @request-cinema/server dev` runs the server with `tsx watch` (unverified). `pnpm dev` runs every app (unverified).
- `docker compose up --build` (unverified). No benchmark script exists.

## Architecture and flow
- **Ingest** (`apps/server/src/http/routes.ts`): `POST /v1/traces` → `decodeOtlpJson` (Zod) → group spans by traceId → `normalizeTrace` (redacts attributes) → `IngestionPipeline.enqueue` (`pipeline/queue.ts`: bounded at 5000, drops the oldest, drains 50 at a time to `StorageAdapter.putTrace`). SSE subscribers on `/api/stream` receive the trace in the same handler.
- **Read**: `/api/traces` and `/api/traces/:id` serialize `bigint` values as strings. `/api/graph` runs `buildSceneGraph` → `layoutMetroGraph`. `/api/stats/:opKey`, `/api/source` and `/api/history` (git) are also available.
- **Render** (`packages/cinema-react/src/RequestCinema.tsx`): build and lay out the graph from the trace, then on each clock tick call `timeline(trace, layout, clock.now())` → `SceneState` → `PixiRenderer.draw`. Time comes from the `Clock` interface (`ManualClock`, `ScrubClock`).
- **Server wiring** (`apps/server/src/main.ts`): `loadConfig()` (Zod env: `PORT`, `STORAGE_TYPE`, `SQLITE_PATH`, `SOURCE_ROOT`, `CORS_ORIGIN`, ...) picks the store, builds the pipeline, calls `createRouter(config, store, pipeline)`, and drains on SIGINT/SIGTERM.
- **Web app**: browser-only. Data comes from `test-kit` fixtures or from `ImportModal` (`decodeOtlpJson` + `normalizeTrace`). It calls the server over HTTP (`features/server`, TanStack Query for fetching, Zustand for the source toggle and selection).

## Conventions
- Named exports only (except route files). Each package exposes `src/index.ts` as barrel re-exports and is consumed through `exports` → `dist/`. Relative imports carry the `.js` suffix.
- Folders and files are kebab-case (`graph-builder/builder.ts`), React components are PascalCase `.tsx`, and hooks are `useX.ts`.
- Biome style: 2 spaces, single quotes, semicolons, 100-column lines. `any` and non-null `!` are errors. Use `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, so write `?: T | undefined`.
- Branded IDs come from `asTraceId` / `asSpanId`. Hand-written interfaces in `trace-model/src/types.ts` are paired with schemas typed `z.ZodType<T>` in `schemas.ts`. Durations are `bigint` nanoseconds (`startNs`/`endNs`) and are converted with `durationMs`.
- Dependencies are passed through constructors or arguments (`new IngestionPipeline(store)`, `createRouter(config, store, pipeline)`), with no DI container. Storage is async behind `StorageAdapter`.
- Server handlers return `c.json({ error }, 4xx)` and do not throw. Normalizers repair bad input and record `RepairNote`s rather than rejecting it.
- Tests are co-located `*.test.ts` files using Vitest `describe`/`it` with fixtures from `@request-cinema/test-kit`. Server tests call `app.request(...)` against `createRouter` with `MemoryStore`. Property tests use fast-check (`otlp/src/property.test.ts`). Tests use `ManualClock` and seeded RNG, never real time or sleeps.
- `.cursor/rules/project.mdc` asks for files under 250 lines. `App.tsx`, `InspectorPanel.tsx`, `normalizer.ts` and `fixtures.ts` already exceed that.

## Where to change X
- **Add a server endpoint**: add a route in `createRouter` (`apps/server/src/http/routes.ts`), validate the input with Zod, and add a test in `apps/server/src/server.test.ts`.
- **Add an OTLP repair or normalizer**: write a pure function in `packages/otlp/src/normalizer.ts`, wire it into `normalizeTrace`, and add unit and fast-check property tests.
- **Change redaction**: edit `packages/otlp/src/redaction.ts` (`isSensitiveKey`, `scrubPrimitive`). Redaction must run before storage and before SSE.
- **Add a storage backend**: implement `StorageAdapter` (`packages/store/src/adapter.ts`), export it from `index.ts`, select it in `apps/server/src/main.ts` and `config/env.ts`, and extend `store.test.ts`.
- **Change the animation or layout**: edit `packages/cinema-engine/src/{timeline,layout,effects}`. Keep it deterministic, inject time and randomness (`Clock`, `EngineRng`), and test with `engine.test.ts` fixtures.
- **Add a demo scenario or fixture**: add a fixture in `packages/test-kit/src/fixtures.ts` and wire it into the scenario buttons in `apps/web/src/App.tsx`.

## Guardrails
- `cinema-engine` must stay pure: no DOM, React, network, `Date.now()` or `Math.random()`. `timeline` must stay deterministic.
- Do not edit `pnpm-lock.yaml` by hand, and do not commit `dist/`, `*.tsbuildinfo`, `.turbo/`, `coverage/` or `apps/docs/.astro/` (they are gitignored build output). Ask before adding dependencies.
- Published packages are every `packages/*` except `config` and `test-kit`. Changesets ignores the apps. Treat each package's `index.ts` exports as public API, and add a changeset (`pnpm changeset`) when you change a published package.
- `source-resolver` must only read files inside the configured roots (`isSafePath`).
- Write commits as `type(scope): subject`. The scopes are listed in `CONTRIBUTING.md`.
- Before finishing, run `pnpm verify`. CI (`.github/workflows/ci.yml`) runs the same steps with `test:coverage`.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
