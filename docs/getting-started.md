# Getting Started with Request Cinema

Request Cinema provides an intuitive way to observe distributed systems by animating OpenTelemetry traces as trains on an architectural metro map.

## 📦 Installation & Quick Start

### 1. Run via Docker Compose
The easiest way to start Request Cinema is with Docker:

```bash
docker compose up -d
```
This starts the server on `http://localhost:3000` (OTLP/HTTP ingest, REST API and SSE). The web UI is a separate Vite app: run `pnpm --filter @request-cinema/web dev` and open `http://localhost:5173`.

### 2. Configure Your Applications
Point your OpenTelemetry exporters to the Request Cinema ingest endpoint:
- **Endpoint**: `http://localhost:3000/v1/traces`
- **Protocol**: `http/protobuf` or `http/json`

### 3. In-Browser Demo
If you don't have a backend running, open the web app and click **Import** to load sample traces or drag-and-drop your own `.json` trace files directly into the browser.
