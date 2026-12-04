# Request Cinema: Build Progress

Tracks the build phases from `docs/MASTER_SPEC.md` against the code as it is today.
`[x]` means the code exists and was checked. `[ ]` means the item is partly built or not built.
Each note says what is missing. The code is the source of truth.

---

## Phase 0: Foundation (Repo, Tooling, CI Skeleton)
- [x] Task 1: Monorepo scaffold (pnpm workspaces, Turborepo, Biome, dependency-cruiser, Vitest workspace)
- [x] Task 2: Strict tsconfig presets (`base`, `node`, `react`, `library`) with project references
- [x] Task 3: Devcontainer, `.editorconfig`, `.nvmrc`, `.gitignore`, issue and PR templates, CODEOWNERS, LICENSE (MIT)
- [ ] Task 4: GitHub Actions workflows. Built: `ci.yml`, `security.yml`, `release.yml`. Not built: mutation, soak and preview workflows.
- [x] Task 5: Changesets and Renovate configured
- [ ] Task 6: commitlint (Conventional Commits) configured. Husky and lint-staged git hooks are not wired up: lint-staged is installed, but no hook runs it.
- [ ] Phase 0 Acceptance Criteria: clean install, build, test and boundary lint all run in CI. Boundary lint is configured, but its enforcement was not separately verified.

## Phase 1: Trace Model, Fixtures, Test Kit
- [x] Task 1: `trace-model` Zod schemas, branded IDs, Trace/Span types, duration, children and critical-path helpers
- [x] Task 2: `test-kit` seeded generator and hand-written fixtures, with fast-check arbitraries
- [x] Task 3: `ManualClock` and seeded RNG helpers
- [ ] Phase 1 Acceptance Criteria: 100% branch coverage is not enforced. CI thresholds are lines 80, branches 70, functions 75, statements 80.

## Phase 2: OTLP Decoding and Normalization
- [ ] Task 1: Decode OTLP/HTTP JSON. JSON decoding with a size limit is built. Protobuf decoding is not built, and `protobufjs` was removed as unused.
- [x] Task 2: Normalizers for IDs, orphan repair, clock skew, cycle breaking, negative durations and semconv mapping (`packages/otlp/src/normalizer/`). Attribute truncation was not located.
- [x] Task 3: Pattern-based redaction before storage (`packages/otlp/src/redaction.ts`)
- [ ] Task 4: Contract tests with recorded payloads. Three real-SDK fixtures exist (Node, Go, .NET). Java and Python fixtures do not.
- [ ] Phase 2 Acceptance Criteria: the property test runs 1000 cases, not 10k. Fixtures decode.

## Phase 3: Engine Core (Pure, No DOM)
- [ ] Task 1: `graph-builder` derives the architecture graph. Stable-ID behaviour was not verified.
- [ ] Task 2: `layout` layered layout with octilinear routing. Octilinear routing exists. Station collision avoidance was not located.
- [x] Task 3: `timeline` maps `(trace, layout, t)` to scene state, with keyframes, compression and error derailment
- [x] Task 4: `effects` heat score, colour ramps and colour-blind palette
- [x] Task 5: `picking` (rbush index) and `camera`
- [ ] Task 6: `clock`. `ManualClock` and `ScrubClock` exist. No `RealClock` was found.
- [ ] Phase 3 Acceptance Criteria: determinism and purity are tested. Snapshot tests were not verified.

## Phase 4: Renderer and React Wrapper
- [ ] Task 1: `cinema-renderer-pixi`. The renderer draws with the 2D canvas API. It has no WebGL, glow shader, LOD or pooling. `pixi.js` is declared but unused.
- [x] Task 2: `cinema-react` provides `<RequestCinema />`, `useClock` and `useSceneState`
- [ ] Task 3: Component visual states and stories. No stories or Storybook exist.
- [ ] Phase 4 Acceptance Criteria: 60fps rendering and memory tests. Neither exists.

## Phase 5: Web Application
- [x] Task 1: React 19 app shell with a dark theme
- [ ] Task 2: Traces list with search and filters. The live badge exists. No virtualised list exists, and search and filters live in the store package only.
- [x] Task 3: Player with controls, scrubber, step and speed
- [ ] Task 4: Interactive map with heat and colour-blind toggle. No legend was found.
- [ ] Task 5: Inspector with Overview, Attributes, Code, Git and Repairs tabs. The Git tab reads real blame and history from `GET /api/history`. The Code tab shows the recorded location and no code snippet. Code highlighting is not built.
- [ ] Task 6: Import of OTLP JSON. Zipkin and Jaeger import are not built.
- [ ] Task 7: Accessible table view. It exists. WCAG 2.2 AA conformance was not verified.
- [x] Task 8: Keyboard shortcuts modal (`?`)
- [x] Task 9: Web app talks to the server over HTTP (TanStack Query and Zustand, `features/server/`). An integration test covers the request flow.
- [ ] Phase 5 Acceptance Criteria: a bundle budget is not enforced. Vite warns at 1000 kB only.

## Phase 6: Server, Storage, Live Mode
- [x] Task 1: `store` StorageAdapter with a SQLite adapter (WAL mode, percentiles) and an in-memory adapter
- [x] Task 2: `apps/server` Hono app with OTLP ingest, REST, SSE, metrics and health endpoints
- [ ] Task 3: Bounded pipeline with graceful drain. The queue drops the oldest trace when full, so ingest is not lossless.
- [x] Task 4: Zod-validated env config
- [ ] Task 5: Security. CORS and path-traversal guards exist (CORS defaults to `*`). Rate limiting is not built.
- [x] Task 6: `source-resolver` with a resolution ladder and Git log and blame
- [ ] Task 7: Self-telemetry. Only a Prometheus `/metrics` endpoint exists. The server does not instrument itself with OpenTelemetry.
- [ ] Phase 6 Acceptance Criteria: contract tests exist. Sustained-ingest and zero-loss tests do not exist, and the drop-oldest queue contradicts zero loss.

## Phase 7: SDK Helper & Example System
- [x] Task 1: `sdk-node` helper with a call-stack span processor. The `endpoint` option is not used yet.
- [ ] Task 2: `examples/shop-microservices` compose demo. The compose file exists. No load generator was found.
- [x] Task 3: SDK integration documentation (`docs/instrumentation-guide.md`)
- [ ] Phase 7 Acceptance Criteria: the one-command run and live trains were not verified end to end.

## Phase 8: Hardening, Performance, A11y, Security
- [ ] Task 1: Soak and chaos tests. None exist.
- [ ] Task 2: Performance budgets. Not verified or enforced.
- [ ] Task 3: Accessibility pass. `docs/a11y.md` exists. No a11y tests or tooling exist.
- [ ] Task 4: Security pass. `docs/threat-model.md` exists. CI runs `pnpm audit` at critical level only. No SBOM exists.
- [ ] Phase 8 Acceptance Criteria: not met. See the tasks above.

## Phase 9: Docs, Demo, Release, Launch
- [x] Task 1: README with badges, a diagram and a comparison table
- [x] Task 2: `ARCHITECTURE.md` and ADRs in `docs/adr/`
- [x] Task 3: Guides: getting started, instrumentation, threat model, a11y
- [ ] Task 4: Release workflow and Docker image. `release.yml` publishes packages. The Dockerfile exists, but no workflow builds or pushes an image.
- [x] Task 5: CONTRIBUTING, SECURITY, CODE_OF_CONDUCT and LICENSE
- [ ] Phase 9 Acceptance Criteria: one-command clone and run was not verified end to end.
