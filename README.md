<p align="center">
  <img src="docs/assets/banner.svg" alt="InterviewIQ AI — AI Mock Interview Coach" width="100%" />
</p>

<h1 align="center">InterviewIQ AI</h1>
<p align="center">
  <strong>AI Mock Interview Coach · Voice Intelligence · Resume Matching · Rubric Feedback</strong>
</p>

**InterviewIQ AI** is a full-stack interview preparation platform built for students and software engineers. It combines customizable mock interviews, live browser voice/text answers, speaking pace & filler-word analytics, in-memory PDF/DOCX resume matching, an ethical Practice Copilot, and weighted rubric evaluations with downloadable PDF reports.

> **Honest AI & Privacy Policy:** InterviewIQ AI never fabricates AI evaluation scores, hiring probabilities, or fake progress charts. When no server-side LLM API key is configured, AI endpoints return an explicit `503 AI_NOT_CONFIGURED` status, while deterministic analytics, voice metrics, demo question banks, and an isolated **Hackathon Demo Mode** remain clearly labeled.

---

## Problem Statement & Proposed Solution

- **Problem:** Candidates frequently practice interview questions passively without structured feedback on *what* points they missed, whether behavioural answers follow the STAR framework, or *how* fast and filler-heavy they speak under pressure.
- **Proposed Solution:** InterviewIQ AI pairs an interactive practice room and non-spoiler Practice Copilot with browser-side Voice Intelligence (WPM, filler words, pauses) and server-side structured AI evaluations across five documented criteria, turning every practice session into trackable progress.

---

## Main Features

- **Smart Interview Configuration Engine (`/interview/setup`)** — Choose from 12+ roles or custom roles, seniority (`Fresher`–`Senior`), interview round (`HR`, `Technical`, `Behavioural`, `Coding`, `System Design`, `Mixed`), difficulty (`Easy`–`Expert`), duration, question count, language (`English`, `Tamil`, `Hindi`), interviewer persona, optional resume upload, and job description.
- **Animated AI Interviewer Room (`/interview/room`)** — Lightweight animated AI orb (`Idle`, `Listening`, `Thinking`, `Speaking`), browser SpeechSynthesis playback, Web Speech API (`SpeechRecognition`) live transcription with editable text fallback, `409` duplicate guards, and adaptive follow-up questions.
- **Voice Intelligence & Speaking Coach (`/voice-coach`)** — Timed 1-, 2-, and 3-minute speaking drills tracking words per minute (`WPM`), 8 common filler words highlighted directly in the transcript, and Web Audio pause timelines—without ever uploading raw microphone audio.
- **Resume Analyzer & JD Matcher (`/resume-analyzer`)** — In-memory PDF and DOCX extraction (5 MB cap, `%PDF-`/ZIP signature verification), skill/project extraction, and job description gap analysis.
- **AI Answer Evaluation & PDF Reports (`/interviews/:id/report`)** — Backend-weighted rubric (**Relevance 25%**, **Clarity 20%**, **Depth 20%**, **Structure 15%**, **Technical Accuracy 20%**), STAR checker for behavioural prompts, Recharts radar/trend dashboards (`/analytics`), and zero-dependency `%PDF-1.4` report export.
- **AI Interview Copilot (`/copilot` & Room Drawer)** — Practice-only chat with non-spoiler hints, interactive **Answer Structure Builder** (STAR, Technical, Coding, System Design), 12-subject **Technical Concept Explainer**, XSS-safe Markdown (`SafeMarkdown`), and score-backed learning recommendations.
- **Isolated Hackathon Demo Mode (`/demo`)** — 4-step guided judge walkthrough stamped `DEMO DATA` that never pollutes real analytics or requires live AI keys.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM 7, Framer Motion, Recharts, Lucide React, Axios |
| **Browser APIs** | Web Audio API (`AnalyserNode`), Web Speech API (`SpeechSynthesis`, `SpeechRecognition`) |
| **Backend** | Node.js (ESM), Express 5, Zod, Helmet, CORS, `express-rate-limit`, Multer, `pdf-parse`, `mammoth` |
| **Database** | MongoDB + Mongoose 8 (connection-pooled persistence with automatic in-memory fallback) |
| **AI Providers** | Isolated server adapter supporting OpenAI, Google Gemini, and Anthropic |
| **Testing** | Node.js native test runner (`node --test`) + ESLint |

---

## Architecture Overview

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed Mermaid diagrams, data flows, Mongoose indexes, and middleware ordering.

```text
interviewiq-ai/
├── .github/                  # Issue and Pull Request templates
├── docs/
│   ├── assets/                        # banner.svg, logo.svg
│   ├── screenshots/                   # Captured UI screenshot directory
│   ├── API.md                         # Full REST API & validation reference
│   ├── ARCHITECTURE.md                # System architecture & Mermaid diagrams
│   ├── DEPLOYMENT.md                  # Vercel, Render/Railway & MongoDB Atlas guide
│   ├── USER_GUIDE.md                  # End-to-end user guide
│   ├── HACKATHON_PITCH.md             # 3-5 minute judge demo sequence
│   ├── HACKATHON_PRESENTATION_PACKAGE.md # Full slide outline & 26 judge Q&As
│   └── FINAL_RELEASE_REPORT.md        # Verified Milestone & Release Candidate audit report
├── backend/                  # Express 5 API, Mongoose models, AI adapters, Zod validators, tests
├── frontend/                 # React 19 + Vite SPA, Vercel/Netlify SPA configs, unit tests
├── .env.example              # Consolidated root environment variable reference
├── render.yaml               # Render deployment blueprint (placeholder env vars only)
├── CONTRIBUTING.md           # Contribution workflow & verification checklist
└── CODE_OF_CONDUCT.md        # Community guidelines
```

---

## Screenshots

> Add captured screenshots to `docs/screenshots/` using the filenames below (see [docs/screenshots/README.md](docs/screenshots/README.md)).

| Screen | Expected File | Description |
| --- | --- | --- |
| **Dashboard Overview** | `docs/screenshots/dashboard.png` | Live telemetry KPIs, AI orb preview, category grid, quick tools |
| **Interview Setup Engine** | `docs/screenshots/setup.png` | Role selector, persona options, resume upload, live summary |
| **AI Interview Room** | `docs/screenshots/interview-room.png` | Animated AI avatar, live waveform, transcript editor & Copilot |
| **Speaking Coach** | `docs/screenshots/voice-coach.png` | WPM gauge, filler-word highlighting, pause timeline |
| **Evaluation & PDF Report** | `docs/screenshots/report.png` | Weighted score breakdown, STAR cards, and PDF export |

---

## Installation & Environment Setup

### Prerequisites
- **Node.js** `>= 20` (tested on `v26.10.0`)
- **npm** `>= 10` (on Windows PowerShell, use `npm.cmd` if script execution policy blocks `npm`)
- **MongoDB** *(optional locally; recommended for production persistence)*
- **LLM API Key** *(optional: OpenAI, Google Gemini, or Anthropic)*

### 1. Install Dependencies & Create `.env` Files

```powershell
# Backend setup
cd backend
npm.cmd install
Copy-Item .env.example .env

# Frontend setup
cd ..\frontend
npm.cmd install
Copy-Item .env.example .env
```

See [.env.example](.env.example) for a combined reference. Never commit `.env` files or real credentials.

#### Key Environment Variables (`backend/.env` & `frontend/.env`)

| File | Variable | Default | Description |
| --- | --- | --- | --- |
| `backend/.env` | `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `backend/.env` | `PORT` | `5000` | Express server port |
| `backend/.env` | `MONGODB_URI` | *(empty)* | MongoDB Atlas/local URI (empty runs in-memory fallback) |
| `backend/.env` | `MONGODB_DB_NAME` | `interviewiq_ai` | MongoDB database name |
| `backend/.env` | `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins |
| `backend/.env` | `RATE_LIMIT_WINDOW_MS` | `900000` | Sliding window in ms |
| `backend/.env` | `RATE_LIMIT_MAX` | `100` | Global API requests per window (AI routes capped at `25`) |
| `backend/.env` | `AI_PROVIDER` | `unconfigured` | `unconfigured`, `openai`, `gemini`, or `anthropic` |
| `backend/.env` | `AI_MODEL` | *(empty)* | e.g., `gpt-4o-mini`, `gemini-2.5-flash`, `claude-3-5-haiku-latest` |
| `backend/.env` | `AI_API_KEY` | *(empty)* | Server-only API key |
| `backend/.env` | `AI_TIMEOUT_MS` | `15000` | Outbound AI timeout in ms |
| `frontend/.env` | `VITE_API_BASE_URL` | `http://localhost:5000` | Backend base URL for Axios |

---

## Running Locally

Start the backend API server (Terminal 1):

```powershell
cd backend
npm.cmd run dev
```

Start the frontend dev server (Terminal 2):

```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173` in Chrome or Edge for full Web Speech API support.

---

## Database & AI Provider Configuration

- **MongoDB Indexes & Backups:** `InterviewRecord`, `VoiceSessionRecord`, and `SystemHeartbeat` automatically create performance indexes and re-hydrate on startup. Verify live readiness at `GET /api/health/database`. For production on MongoDB Atlas, enable automated snapshots / Point-in-Time Recovery.
- **AI Provider Setup:** Set `AI_PROVIDER`, `AI_MODEL`, and `AI_API_KEY` inside `backend/.env`, restart the backend, and verify `GET /api/health/ai` returns `200 OK` (`configured: true`).

---

## API Overview

See [docs/API.md](docs/API.md) for complete payload schemas, validation rules, error codes, and rate limits across:
- **Health:** `/api`, `/api/health`, `/api/health/database`, `/api/health/ai`
- **Interviews & Evaluation:** `/api/interviews/configure`, `/api/questions`, `/api/interviews/:id/answers`, `/progress`, `/evaluate`, `/report`, `/report/pdf`, `/generate-questions`, `/follow-up`
- **Analytics, Resume, Voice & Copilot:** `/api/analytics/*`, `/api/resume/*`, `/api/voice-analysis/*`, `/api/copilot/*`

---

## Hackathon Demo Mode

For presentations without live AI keys:
1. Click **Hackathon Demo Mode** in the Dashboard Hero or open `/demo`.
2. Step through **Sample Setup → AI Room Preview → Sample Report (`DEMO DATA`) → Live AI Status**.
3. Click **Exit Demo Mode** at any time; no demo data is ever mixed into real user analytics.

---

## Verification & Testing

```powershell
# Backend API, security, and workflow integration suites
cd backend
npm.cmd test

# Frontend ESLint, production Vite build, and unit/bundle checks
cd ..\frontend
npm.cmd run lint
npm.cmd run build
npm.cmd test
```

---

## Security & Privacy Highlights

- AI keys and database credentials remain strictly server-side (`frontend/dist/` is verified clean by automated tests).
- Uploaded resumes (5 MB max PDF/DOCX) undergo magic-byte checks and are parsed in memory without permanent disk storage.
- Microphone audio stays local to the browser; AI Markdown renders via XSS-safe JSX (`SafeMarkdown.jsx`).
- Active sessions are protected by per-interview `x-session-token` ownership checks, Helmet security headers, strict CORS allowlists, and production error sanitization.

---

## Known Limitations & Future Enhancements

- **Known Limitations:** Uses temporary `sessionStorage` tokens instead of full user login/OAuth (workspace-scoped history endpoints are not intended for public multi-tenant deployment without adding authentication); Web Speech API varies by browser vendor (typed answer fallback always works); live LLM and database persistence depend on `.env` configuration.
- **Future Enhancements:** HttpOnly JWT / OAuth user authentication, opt-in cloud resume storage, expanded multilingual TTS voices, and automated Playwright + `axe-core` browser regression testing in CI.

---

## Production Deployment & Additional Documentation

- **Deployment Guide:** See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), [render.yaml](render.yaml), [frontend/vercel.json](frontend/vercel.json), and [frontend/public/_redirects](frontend/public/_redirects):
  - **Frontend:** Vercel (`frontend/`, build `npm run build`, output `dist`, set `VITE_API_BASE_URL`).
  - **Backend:** Render (`render.yaml`) or Railway (`backend/`, start `npm start`, verify `/api/health`, `/api/health/database`, `/api/health/ai`).
  - **Database:** MongoDB Atlas (`MONGODB_URI`).
  - **Rollback:** Roll back stateless frontend/backend releases to previous verified commits in Vercel/Render; keep database schema updates additive alongside MongoDB Atlas snapshots.
- **User Guide & Presentation Docs:** [docs/USER_GUIDE.md](docs/USER_GUIDE.md), [docs/HACKATHON_PITCH.md](docs/HACKATHON_PITCH.md), [docs/HACKATHON_PRESENTATION_PACKAGE.md](docs/HACKATHON_PRESENTATION_PACKAGE.md), and [docs/FINAL_RELEASE_REPORT.md](docs/FINAL_RELEASE_REPORT.md).

---

## Contributing & License

- Contributions are welcome — please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening an issue or pull request.
- **License:** No open-source license file has been applied yet pending repository owner selection (MIT or Apache-2.0 recommended).
