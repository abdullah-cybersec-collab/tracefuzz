<div align="center">
 
# 🔍 TraceFuzz
 
### *Every threat leaves a signal. We map it.*
 
**Fuzz. Scan. Prioritize. All from one real-time defensive security console.**
 
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![SARIF](https://img.shields.io/badge/SARIF-2.1.0-8B0000)
![CycloneDX](https://img.shields.io/badge/CycloneDX-1.5-8B0000)
 
[Features](#-features) • [How It Works](#-how-it-works) • [Quick Start](#-quick-start) • [API](#-api-reference) • [Safety](#-scope--safety) • [Creator](#-creator)
 
</div>
 
---
 
## 💡 Why TraceFuzz?
 
Security signals are scattered: fuzzer output in one terminal, static analysis in another, CVE feeds in a browser tab. **TraceFuzz brings them together**, so you can see what's happening, decide what matters and export the evidence.
 
Built for **cybersecurity students**, **SOC analysts** and **developers** who want clear triage without the clutter.
 
| You want to… | TraceFuzz gives you… |
| --- | --- |
| 🧪 Watch fuzzing as it happens | Live exec/s, branch coverage and corpus growth |
| 🔎 Catch risky code | Delta-cached static scanning that skips unchanged files |
| 🎯 Know what to fix first | CISA KEV entries enriched with EPSS scores |
| 📤 Share your results | SARIF, CycloneDX, CSV and audit JSON exports |
 
---
 
## ✨ Features
 
### 🧪 Live Fuzzing Telemetry
Continuously fuzzes three safe, built-in JavaScript parser targets and streams deduplicated findings over WebSockets.
 
`json-strict-parser` · `url-query-codec` · `artifact-path-guard`
 
### 🔎 Workspace Static Analysis (SAST)
Scans source and config files using **SHA-256 delta caching**, and auto-resolves fixed findings on full re-scans. It looks for:
 
- XSS sinks, dynamic code execution and command execution risks
- Hardcoded secrets and private keys
- Wildcard CORS, disabled TLS verification and security header hygiene
 
### 🌐 Threat Intelligence
 
| Source | What it adds |
| --- | --- |
| **OSV.dev** | Published npm advisories for `package.json` or any manifest you paste |
| **CISA KEV** | Known exploited vulnerabilities, ransomware flags and remediation guidance |
| **FIRST.org EPSS** | 30-day exploitation probability and percentile for every KEV CVE |
 
⏱️ **Auto-Scan:** refresh every `1m`, `5m`, `15m` or `1h`, with an on/off toggle, live countdown and manual **Run Scan** button.
 
### 🤝 Distributed Worker Sync
HMAC-SHA256 authenticated coordinator endpoints, periodic corpus merging and centralized finding deduplication.
 
### 📦 Industry-Standard Exports
 
| Format | Endpoint | Highlights |
| --- | --- | --- |
| **SARIF 2.1.0** | `/api/export/sarif` | Works with GitHub Code Scanning and VS Code SARIF Viewer |
| **CycloneDX 1.5 SBOM** | `/api/export/sbom` | Built from `package.json` with live OSV advisories |
| **CSV** | `/api/export/csv` | Neutralizes spreadsheet formula injection |
| **Audit JSON** | `/api/compliance/export` | Immutable trail of scans, triage, downloads and connector changes |
 
🔐 Stored regression fixture metadata is encrypted at rest with **AES-256-GCM**.
 
### 🤖 AI Assistant
A compact floating chat card, powered server-side by Gemini, for triage summaries, coverage insights and remediation guidance.
 
### 🎨 Designed for Humans
- 6 themes (**Dark Red** by default) with dark and light modes
- English and **Urdu (RTL)**, plus Read Page narration
- `Ctrl+K` command palette and `?` shortcuts help
- Local/UTC clocks, toggleable animated cursor, back-to-top and a Creator section
 
---
 
## 🧭 How It Works
 
```mermaid
flowchart LR
    A[🧪 Parser fuzzers] --> E[⚙️ TraceFuzz server]
    B[📁 Workspace files] --> E
    C[🌐 OSV · KEV · EPSS] --> E
    D[🤝 External workers] -->|HMAC-SHA256| E
    E -->|WebSocket| F[📊 Live dashboard]
    E --> G[📦 SARIF · SBOM · CSV · JSON]
```
 
---
 
## 🚀 Quick Start
 
```bash
npm install             # 1. Install dependencies
cp .env.example .env    # 2. Add any optional keys
npm run dev             # 3. Launch
```
 
Then open **http://localhost:3000**. The app and WebSocket server start together.
 
<details>
<summary><b>⚙️ Environment variables (all optional)</b></summary>
 
<br>
 
| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Enables the AI Assistant (`POST /api/assistant`) |
| `APP_URL` | Hosted app URL for self-referential links |
| `CLUSTER_SHARED_SECRET` | HMAC-SHA256 secret for external fuzzing workers |
| `FINDINGS_ENCRYPTION_KEY` | 64-char hex key (32 bytes) for AES-256-GCM encryption |
 
</details>
 
<details>
<summary><b>🏗️ Type-check and build</b></summary>
 
<br>
 
```bash
npm run lint
npm run build
```
 
</details>
 
---
 
## 🛠️ Tech Stack
 
| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript (strict), Vite, Tailwind CSS v4, Recharts, Lucide React |
| **Backend** | Express, `ws`, Node.js `crypto` |
| **AI** | `@google/genai` (server-side proxy) |
| **Live feeds** | OSV.dev, CISA KEV, FIRST.org EPSS |
 
---
 
## 🔌 API Reference
 
<details>
<summary><b>View key endpoints</b></summary>
 
<br>
 
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server status and latest scan summary |
| `GET` | `/api/state` | Full dashboard snapshot (runs, findings, cluster, operations, scanSummary) |
| `POST` | `/api/scan/workspace` | Incremental (`{ full: false }`) or full (`{ full: true }`) scan plus live feeds |
| `POST` | `/api/scan/config` | Configure auto-scan (`autoScanEnabled`, `autoScanIntervalSec`) |
| `POST` | `/api/scan/custom` | Scan submitted source code or a `package.json` |
| `GET` | `/api/findings/:id/download` | Download decrypted regression fixture JSON |
| `GET` | `/api/export/sarif` | Export findings as SARIF 2.1.0 |
| `GET` | `/api/export/sbom` | Export CycloneDX 1.5 SBOM |
| `GET` | `/api/export/csv` | Export findings as formula-safe CSV |
| `GET` | `/api/compliance/export` | Export compliance and audit log |
| `POST` | `/api/assistant` | Defensive AI triage assistant |
| `WS` | `/ws` | Real-time telemetry, findings, cluster and scan status |
 
</details>
 
---
 
## ⌨️ Keyboard Shortcuts
 
| Key | Action |
| --- | --- |
| <kbd>Ctrl</kbd> + <kbd>K</kbd> | Command palette |
| <kbd>1</kbd> – <kbd>6</kbd> | Overview, Findings, Cluster, Operations, Targets & API, Creator |
| <kbd>A</kbd> | Toggle AI Assistant |
| <kbd>T</kbd> | Toggle dark / light mode |
| <kbd>?</kbd> | Show shortcuts |
| <kbd>Esc</kbd> | Close dialogs and drawers |
 
---
 
## 🔒 Scope & Safety
 
> [!IMPORTANT]
> TraceFuzz is strictly **defensive** security tooling.
 
- ✅ Runs safely in-process, with no exploit payloads, shellcode or weaponized PoCs.
- 🚫 Does not scan or probe external servers, containers or compiled native binaries. For native C/C++ fuzzing, pair the REST ingest API with AFL++, LibFuzzer or OSS-Fuzz.
- ℹ️ OSV.dev, CISA KEV and EPSS cover *published* vulnerabilities and exploitation intelligence, not undiscovered zero-days.
 
---
 
## 👤 Creator
 
<div align="center">
 
### Abdullah Ansar
**Cybersecurity Student & Aspiring SOC Analyst**<br>
Air University (AU), Pakistan
 
[![GitHub](https://img.shields.io/badge/GitHub-181717?logo=github&logoColor=white)](https://github.com/abdullah-cybersec-collab)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2)](https://www.linkedin.com/in/abdullah-ansar-91485037a)
[![Portfolio](https://img.shields.io/badge/Portfolio-8B0000)](https://abdullahansar-portfolio.ai.studio)
 
📧 abdullahansar483@gmail.com · 2603669@students.au.edu.pk
 
⭐ **Found TraceFuzz useful? Give it a star!** ⭐
 
</div>
 
