# InterviewIQ AI — Hackathon Presentation & Judge Demo Guide

## 1. Project Overview
**InterviewIQ AI** is an AI-powered interview preparation, speaking intelligence, resume matching, and structured feedback platform built with React 19, Express 5, MongoDB/Mongoose, and a modular multi-provider AI service (`OpenAI`, `Google Gemini`, `Anthropic`).

---

## 2. Problem Statement & Proposed Solution
- **Problem:** Candidates preparing for software engineering and product interviews often practice passively without structured feedback on *what* they answered (relevance, clarity, depth, structure, technical accuracy) or *how* they spoke (pacing WPM, filler words, silence pauses). Many generic prep tools also fabricate scores or lack resume/JD grounding.
- **Solution:** InterviewIQ AI unifies:
  1. **Smart Interview Configuration** (role, seniority, interview type, difficulty, language, personality).
  2. **Multimodal Practice Interview Room** (animated AI avatar, SpeechSynthesis, live Web Speech API transcription + editable text fallback).
  3. **Voice Intelligence & Speaking Coach** (client-side WPM speed zone estimation, filler word highlighting, pause timeline).
  4. **Resume Analyzer & JD Matcher** (magic-byte verified in-memory PDF/DOCX extraction + skill gap mapping).
  5. **Structured AI Evaluation & PDF Reports** (5 weighted rubric dimensions + STAR method check + downloadable PDF).
  6. **Practice-Only AI Copilot** (hints without spoilers, interactive STAR/Technical/Coding/System Design structure builder, technical explainer).
  7. **Honest Fallback & Judge Demo Mode** (refuses to invent scores when AI keys are unconfigured; provides a clearly badged `/demo` walkthrough).

---

## 3. System Architecture & Tech Stack
- **Frontend:** React 19, Vite 8 (lazy-loaded routes + vendor chunk splitting), Tailwind CSS v4, Framer Motion (`prefers-reduced-motion` aware), Recharts, Axios (centralized client with session-scoped tokens & idempotent `GET` retries), Lucide React.
- **Backend:** Node.js (ESM), Express 5, Zod request validation, Helmet, strict CORS, rate limiting (`apiRateLimiter` + `evaluationRateLimiter`), Multer memory upload (5 MB), `pdf-parse`, `mammoth`, zero-dependency PDF report writer.
- **Database & AI Boundary:** Mongoose (`InterviewRecord`, `VoiceSessionRecord`, `SystemHeartbeat`) with automatic in-memory fallback when unconfigured; isolated server-side AI adapters behind `aiService.js` (`openai`, `gemini`, `anthropic`).

---

## 4. Main User Workflow (Working Live Features vs. Demo Mode)
- **Live Working Workflow:** Dashboard → Interview Setup (`POST /api/interviews/configure`) → Interview Room (TTS question playback, mic/text answer, `POST /answers`, `GET /progress`) → Voice Coach (`POST /api/voice-analysis/*`) → Resume & JD Match (`POST /api/resume/*`) → Analytics & PDF Export (`GET /api/analytics/*`, `/report/pdf`) → AI Copilot (`POST /api/copilot/*`). *(AI evaluation, personalized question generation, follow-ups, and Copilot chat/explain/plan require a configured server-side AI API key and otherwise return `503 AI_NOT_CONFIGURED`.)*
- **Isolated Demo Mode (`/demo`):** Uses clearly stamped `DEMO DATA` fixtures strictly in client state so judges can inspect every stage end-to-end without polluting real analytics or requiring external LLM credentials.

---

## 5. Security & Privacy Highlights
- **Server-Side Keys Only:** `AI_API_KEY` and `MONGODB_URI` never leave the backend or appear in `frontend/dist/`.
- **Strict Upload & Input Hygiene:** Magic-byte signature checks (`%PDF-`, ZIP `PK`) reject corrupted/encrypted files; AI outputs and Markdown are sanitized (`SafeMarkdown` renders pure React JSX with zero `dangerouslySetInnerHTML`).
- **Session Isolation & Audio Privacy:** Microphone audio is analyzed in-browser via Web Audio API and never uploaded; temporary interview sessions are protected with timing-safe `x-session-token` ownership checks; production mode strips stack traces.

---

## 6. Known Limitations & Future Improvements
- **Known Limitations:** Temporary `sessionStorage` ownership tokens rather than full user accounts/OAuth; Web Speech API depends on browser vendor support (Chromium recommended, text fallback included); live external LLM/MongoDB features depend on environment configuration.
- **Future Improvements:** Full user authentication (HttpOnly JWT/OAuth), cloud object/user-scoped resume history (opt-in), expanded multilingual TTS voices, and Playwright/axe-core CI browser visual regression checks.

---

## 7. 3–5 Minute Hackathon Live Demo Sequence
| Time | Route | Action & Talking Points | Feature Type |
| --- | --- | --- | --- |
| **0:00 – 0:45** | `/` | Introduce Dashboard KPIs (`0`/`—` honest empty state), quick tools, and AI Interviewer Preview orb. | Real App |
| **0:45 – 1:45** | `/demo` | Launch **Hackathon Demo Mode**: step through Sample Setup → interactive AI Room states (`Idle`/`Listening`/`Thinking`/`Speaking`) → `DEMO DATA` 84.5/100 rubric report → Live AI Status honesty banner → **Exit Demo Mode**. | `DEMO DATA` |
| **1:45 – 2:45** | `/interview/setup` → `/interview/room` | Configure a real MERN Technical round, load demo questions (`GET /api/questions`), toggle **AI Practice Copilot → Structure Builder** to outline an answer, insert into workspace, submit answer (`POST /api/interviews/:id/answers`). | Real API |
| **2:45 – 3:45** | `/voice-coach` & `/resume-analyzer` | Show timed 1-minute Speaking Challenge WPM/filler tracking and Resume/JD skill matching. | Real Client + API |
| **3:45 – 4:30** | `/interviews/history` → `/report` & `/system-health` | Open the real session report, export PDF (`GET /report/pdf`), and show live `/api/health`, `/api/health/database`, and `/api/health/ai` telemetry. | Real API |
