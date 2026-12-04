---
title: Quick Start
description: Get started with Request Cinema in less than 5 minutes.
---

## 1. Zero-Server Browser Mode

You can run Request Cinema entirely within your browser without running any backend or database.

1. Clone the repository:
   ```bash
   git clone https://github.com/request-cinema/request-cinema.git
   cd request-cinema
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the web viewer:
   ```bash
   pnpm --filter @request-cinema/web dev
   ```
4. Open [http://localhost:5173](http://localhost:5173) in your browser.
5. Click **Import Trace** to load a local OTLP JSON file or choose one of the built-in sample scenarios (E-Commerce Checkout, Fan-out Search, Retry Storm).

## 2. Full-Stack Mode with OTLP Receiver

To stream live traces into Request Cinema from your OpenTelemetry Collector or microservices:

1. Launch both the backend server and web UI:
   ```bash
   pnpm dev
   ```
2. The Hono server starts on port `3000`: OTLP HTTP JSON ingest at `/v1/traces`, plus the REST API and SSE stream.
3. Configure your OpenTelemetry Collector:
   ```yaml
   exporters:
     otlphttp/cinema:
       endpoint: "http://localhost:3000"

   service:
     pipelines:
       traces:
         receivers: [otlp]
         processors: [batch]
         exporters: [otlphttp/cinema]
   ```

## 3. Docker Compose

Run the entire stack with a pre-instrumented demo microservices environment:

```bash
docker compose up --build
```
Run the web UI with `pnpm --filter @request-cinema/web dev` and open [http://localhost:5173](http://localhost:5173) to view live traffic.
