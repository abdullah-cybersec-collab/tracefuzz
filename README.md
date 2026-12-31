# TraceFuzz

> A real-time defensive security, fuzzing telemetry, and live threat intelligence console.

TraceFuzz combines continuous in-process JavaScript parser fuzzing, SHA-256 delta static source scanning, and live vulnerability feeds from **OSV.dev**, **CISA KEV**, and **FIRST.org EPSS** into one fast, accessible dashboard.

Built for cybersecurity students, SOC analysts, and developers who want clear triage, reproducible evidence, and industry-standard exports without clutter.

---

## Features

- **Live In-Process Fuzzing Telemetry** — Continuously fuzzes three safe built-in JavaScript parser targets (`json-strict-parser`, `url-query-codec`, `artifact-path-guard`), streaming real execution speed (`exec/s`), branch coverage, corpus growth, and deduplicated findings over WebSockets.
- **Real Workspace Static Analysis (SAST)** — Scans source and configuration files with SHA-256 delta caching (skipping unchanged files) for XSS sinks, dynamic code execution, command execution risks, wildcard CORS, hardcoded secrets/private keys, disabled TLS verification, and security header hygiene. Auto-resolves fixed findings on full re-scans.
- **Live Vulnerability & Threat Intelligence**
  - **OSV.dev**: Queries real published npm dependency advisories against `package.json` (and any custom manifest pasted into the UI).
  - **CISA KEV**: Pulls the live Known Exploited Vulnerabilities catalog with vendor/product context, ransomware flags, and remediation guidance.
  - **FIRST.org EPSS**: Enriches every CISA KEV CVE with live 30-day exploitation probability scores and percentiles.
  - **Auto-Scan Scheduler**: Configurable background delta + intelligence refresh (`1m`, `5m`, `15m`, `1h`) with an `Auto ON/OFF` toggle, live countdown, and manual **Run Scan** button.
- **Distributed Worker Sync** — HMAC-SHA256 authenticated worker coordinator endpoints, periodic corpus merging, and centralized finding deduplication.
- **Industry-Standard Exports**
  - **SARIF 2.1.0** (`/api/export/sarif`) — Compatible with GitHub Code Scanning & VS Code SARIF Viewer
  - **CycloneDX 1.5 SBOM** (`/api/export/sbom`) — Software Bill of Materials generated from `package.json` with live OSV advisories
  - **Formula-Safe CSV** (`/api/export/csv`) — Triaged findings export with spreadsheet formula-injection neutralization
  - **Compliance Audit JSON** (`/api/compliance/export`) — Immutable event trail of scans, triage updates, downloads, and connector changes
  - **Encrypted Artifacts** — Stored regression fixture metadata encrypted at rest with **AES-256-GCM**
- **Compact AI Assistant** — Top-right floating chat card powered by server-side Gemini API for defensive triage summaries, coverage insights, and remediation guidance.
- **Modern UX & Accessibility** — 6 curated themes (**Dark Red** default) with Dark/Light modes, English & **Urdu (RTL)** support, Read Page speech narration, Local/UTC dual clocks, custom animated cursor (toggleable), `Ctrl+K` command palette, `?` keyboard shortcuts modal, back-to-top button, and a Creator profile section.

---

## Scope & Safety Notice

TraceFuzz is strictly **defensive** security tooling:
- It runs safely in-process without generating exploit payloads, shellcode, or weaponized PoCs.
- It does not scan or probe external third-party servers, containers, or compiled native binaries (for native C/C++ fuzzing, pair the REST ingest API with external tools such as AFL++, LibFuzzer, or OSS-Fuzz).
- **OSV.dev**, **CISA KEV**, and **FIRST.org EPSS** track *published* vulnerabilities and active exploitation intelligence, not undiscovered remote zero-days.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (strict mode), Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend:** Express, `ws` (WebSockets), Node.js `crypto` (AES-256-GCM & HMAC-SHA256)
- **AI:** `@google/genai` (server-side proxy at `POST /api/assistant`)
- **Live Feeds:** OSV.dev REST API, CISA KEV JSON Feed, FIRST.org EPSS API

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in any optional keys:

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables the server-side AI Assistant (`POST /api/assistant`) |
| `APP_URL` | Optional | Hosted application URL for self-referential links |
| `CLUSTER_SHARED_SECRET` | Optional | HMAC-SHA256 secret for authenticating external fuzzing workers |
| `FINDINGS_ENCRYPTION_KEY` | Optional | 64-char hex key (32 bytes) for AES-256-GCM artifact encryption |

### 3. Run locally

```bash
npm run dev
```

The app and WebSocket server start together on **`http://localhost:3000`**.

### 4. Type-check & build

```bash
npm run lint
npm run build
```

---

## Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server status and latest real scan summary |
| `GET` | `/api/state` | Full dashboard snapshot (runs, findings, cluster, operations, scanSummary) |
| `POST` | `/api/scan/workspace` | Trigger incremental (`{ full: false }`) or full (`{ full: true }`) scan + live feeds |
| `POST` | `/api/scan/config` | Configure background auto-scan (`autoScanEnabled`, `autoScanIntervalSec`) |
| `POST` | `/api/scan/custom` | Scan submitted source code or a `package.json` manifest |
| `GET` | `/api/findings/:id/download` | Download decrypted regression fixture JSON |
| `GET` | `/api/export/sarif` | Export findings as **SARIF 2.1.0** |
| `GET` | `/api/export/sbom` | Export workspace **CycloneDX 1.5 SBOM** |
| `GET` | `/api/export/csv` | Export findings as formula-safe CSV |
| `GET` | `/api/compliance/export` | Export compliance & audit JSON log |
| `POST` | `/api/assistant` | Defensive AI triage assistant |
| `WS` | `/ws` | Real-time telemetry, findings, cluster, and scan status stream |

---

## Keyboard Shortcuts

- `Ctrl + K` — Open quick command palette
- `1`–`6` — Switch between **Overview**, **Findings**, **Cluster**, **Operations**, **Targets & API**, and **Creator**
- `A` — Toggle AI Assistant
- `T` — Toggle Dark / Light mode
- `?` — Show keyboard shortcuts
- `Esc` — Close open dialogs and drawers

---

## Creator

**Abdullah Ansar** — Cybersecurity Student & Aspiring SOC Analyst, Air University (AU), Pakistan

- **GitHub:** [github.com/abdullah-cybersec-collab](https://github.com/abdullah-cybersec-collab)
- **LinkedIn:** [in/abdullah-ansar-91485037a](https://www.linkedin.com/in/abdullah-ansar-91485037a)
- **Portfolio:** [abdullahansar-portfolio.ai.studio](https://abdullahansar-portfolio.ai.studio)
- **Email:** abdullahansar483@gmail.com · 2603669@students.au.edu.pk

> *"Every threat leaves a signal. We map it."*
