# InterviewIQ AI — System Architecture

This document describes the verified architecture implemented in the InterviewIQ AI repository across the frontend SPA, Express REST API, MongoDB persistence layer, isolated AI provider adapters, and browser audio/speech subsystem.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    U["Candidate / Judge (Browser)"] --> FE["React 19 + Vite 8 SPA<br/>(Router, Framer Motion, Recharts)"]
    U <-->|Mic Audio Stays Local| WA["Browser Web Audio &<br/>Web Speech APIs"]
    FE -->|Axios + x-session-token<br/>JSON / Multipart PDF-DOCX| API["Express 5 REST API<br/>(Helmet, CORS, Rate Limiter)"]
    API --> VAL["Middleware Pipeline<br/>(Zod Validation, 100KB Cap,<br/>Magic-Byte Check, Auth Token)"]
    VAL --> SVC["Application Services Layer"]
    SVC -->|Write-through Upsert &<br/>Startup Hydration| DB[("MongoDB Atlas / Local<br/>(In-memory fallback if unset)")]
    SVC -->|Server-Side Keys Only| AI["AI Provider Adapter<br/>(OpenAI / Gemini / Anthropic)"]
```

---

## 2. Frontend Architecture (`frontend/`)

- **Framework & Styling:** React 19, Vite 8 (`vite.config.js`), Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion (`prefers-reduced-motion` aware via `<MotionConfig reducedMotion="user">` and `@media (prefers-reduced-motion: reduce)`), Lucide React, and Recharts.
- **Routing & Code Splitting:** All 16 routes in [App.jsx](file:///c:/Users/USER/Desktop/interviewiq-ai/frontend/src/App.jsx) are lazy-loaded with `React.lazy()` and `<Suspense>`. Vendor bundles are split in `vite.config.js` into `vendor-react`, `vendor-motion`, `vendor-icons`, and `vendor-charts`.
- **Layout Shell:** [DashboardLayout.jsx](file:///c:/Users/USER/Desktop/interviewiq-ai/frontend/src/components/layout/DashboardLayout.jsx) provides the collapsible desktop `Sidebar`, responsive `MobileNavigation` drawer + bottom bar, `Topbar` with live health telemetry, breadcrumbs, skip-to-content link, and global `ToastProvider`.
- **API Communication (`frontend/src/services/`):**
  - `apiClient.js` reads `VITE_API_BASE_URL` (default `http://localhost:5000`), injects per-interview `x-session-token` headers stored in `sessionStorage` (`interviewiq_session_tokens_v1`) exclusively on session-scoped `/api/interviews/:interviewId/*` URLs, and retries **only idempotent `GET` requests** once on transient `ERR_NETWORK` / `ECONNABORTED` / `502` / `504` responses.
  - `apiError.js` normalizes `NETWORK_ERROR`, `REQUEST_TIMEOUT`, `RATE_LIMIT_EXCEEDED`, `AI_NOT_CONFIGURED`, and Zod validation details.
- **Browser Voice & Speech Services:**
  - `MicrophoneService.js` wraps `navigator.mediaDevices.getUserMedia` + Web Audio `AnalyserNode` for waveform bars and silence frames, and guarantees track stop + `AudioContext.close()` on stop/unmount.
  - `SpeechRecognitionService.js` wraps Web Speech API `SpeechRecognition` (with automatic editable text fallback where unsupported).
  - `SpeechService.js` wraps browser `SpeechSynthesis` with question playback, pause/resume/mute, and unmount cancelation.
- **XSS-Safe Rendering:** Copilot responses pass through `SafeMarkdown.jsx` and `copilotHelpers.js`, stripping HTML/script tags and rendering React JSX primitives without `dangerouslySetInnerHTML`.

---

## 3. Backend Architecture (`backend/`)

### Request Lifecycle & Middleware Order ([app.js](file:///c:/Users/USER/Desktop/interviewiq-ai/backend/src/app.js))
1. `app.set('trust proxy', 1)` & `app.disable('x-powered-by')`
2. `helmet({ referrerPolicy: { policy: 'no-referrer' } })`
3. `cors(corsOptions)` — allows configured `CORS_ORIGIN` entries (trailing-slash normalized) and `Content-Type`, `Authorization`, `x-session-token` headers (`403 CORS_ORIGIN_DENIED` otherwise).
4. `requestLogger` — logs `[HTTP] <method> <path> <status> <durationMs>ms` (skips query params, bodies, and `NODE_ENV=test`).
5. `express.json({ limit: '100kb' })` & `express.urlencoded({ extended: true, limit: '100kb' })`.
6. `/api` router guarded by global `apiRateLimiter` (100 req / 15 min default), with stricter `evaluationRateLimiter` (25 req / 15 min) on AI evaluation, question generation, follow-up, resume upload/matching, voice session saving, and Copilot AI routes.
7. Centralized `notFoundHandler` (`404`) and `errorHandler` (normalizes Zod `400`, malformed JSON `400`, payload limit `413`, strips stack traces in `NODE_ENV=production`).

### Server Lifecycle ([server.js](file:///c:/Users/USER/Desktop/interviewiq-ai/backend/src/server.js))
- Emits startup warnings for production misconfigurations (`getProductionConfigWarnings`).
- Connects MongoDB via `connectDatabase()` with production connection pooling (`maxPoolSize: 10`, `socketTimeoutMS: 45000`) and hydrates `InterviewRecord` and `VoiceSessionRecord` documents into memory if connected.
- Configures `keepAliveTimeout = 65000` and `headersTimeout = 66000` for reverse-proxy compatibility and executes graceful `SIGINT`/`SIGTERM` shutdown.

---

## 4. Database Models (`backend/src/models/`)

| Collection / Model | Key Fields | Indexes | Purpose |
| --- | --- | --- | --- |
| `interview_records` (`InterviewRecord`) | `interviewId`, `sessionToken`, `metadata`, `totalQuestions`, `answers[]`, `evaluations[]` | `interviewId` (unique), `updatedAt: -1`, `{ 'metadata.interviewType': 1, 'metadata.difficulty': 1, updatedAt: -1 }` | Persists configured sessions, submitted answers, and AI evaluation results. |
| `voice_session_records` (`VoiceSessionRecord`) | `sessionId`, `mode`, `prompt`, `targetDurationSeconds`, `interviewId`, `language`, `thresholds`, `status`, `results` | `sessionId` (unique), `updatedAt: -1` | Stores derived voice metrics, highlighted filler breakdowns, pause timelines, and coach reports (no raw audio). |
| `system_heartbeats` (`SystemHeartbeat`) | `service`, `status`, `checkedAt` | `createdAt: -1` | Foundational system health schema. |

When `MONGODB_URI` is unset, services run cleanly against in-memory `Map` stores and `/api/health/database` truthfully returns `503`.

---

## 5. Key Processing Flows

### 5.1 AI Answer Evaluation & Duplicate Guard Flow

```mermaid
sequenceDiagram
    participant C as React Interview Room
    participant API as Express Controller
    participant Lock as Concurrency Lock + Auth
    participant AI as aiService Adapter
    participant Store as Session Store + MongoDB

    C->>API: POST /api/interviews/:id/answers/:answerId/evaluate (x-session-token)
    API->>Lock: assertSessionOwnership() + acquireEvaluationLock()
    Lock-->>C: 403 SESSION_ACCESS_DENIED or 409 EVALUATION_IN_PROGRESS (if invalid/busy)
    API->>AI: generateCompletion(systemPrompt, userPrompt)
    AI-->>API: Raw JSON string (or 503 AI_NOT_CONFIGURED / 504 Timeout)
    API->>API: extractJsonObject() + Zod validation + Backend weighted score (25/20/20/15/20)
    API->>Store: saveEvaluationResult() + async MongoDB upsert
    API-->>C: 201 Created { cached: false, evaluation }
```

### 5.2 Resume Upload & Parsing Security Flow
- `uploadResumeMiddleware` (`multer.memoryStorage()`, 5 MB cap, 1 file max) rejects oversized payloads before buffering to disk.
- `resumeParser.service.js` checks extension (`.pdf`/`.docx`), MIME type, magic bytes (`%PDF-` or ZIP `0x50 0x4B 0x03 0x04`), and PDF `/Encrypt` markers, extracts plain text via `pdf-parse` / `mammoth`, strips control characters, and discards binary buffers immediately.

### 5.3 Isolated AI Provider Boundary (`backend/src/services/ai/`)
- `aiService.js` selects `OpenAIProvider`, `GeminiProvider`, `AnthropicProvider`, or `UnconfiguredAIProvider` solely from backend `.env` (`AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, `AI_TIMEOUT_MS`).
- All outbound HTTP calls run through `httpClient.js` (`fetchJsonWithTimeout` with `AbortController`), mapping `401/403 -> 502 AI_PROVIDER_AUTH_FAILED`, `429 -> 429 AI_PROVIDER_RATE_LIMITED`, timeouts `-> 504 AI_PROVIDER_TIMEOUT`, and malformed JSON `-> 502 AI_MALFORMED_RESPONSE` without ever exposing credentials.
