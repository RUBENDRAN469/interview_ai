# InterviewIQ AI — Complete Hackathon Presentation Package

## 1. Project Overview & Positioning

- **Project Title:** InterviewIQ AI — AI Mock Interview Coach
- **One-Line Tagline:** *Practice smarter, speak clearly, and turn every mock interview into measurable growth.*
- **Short Introduction:** InterviewIQ AI is a full-stack web application that helps students and job seekers prepare for technical, coding, system design, behavioural, and HR interviews using structured voice/text practice, speaking speed & filler-word analytics, resume-to-job matching, and 5-criterion rubric evaluations.
- **Problem Statement:** Many students memorize answers passively or practice without knowing whether their explanation covered the right technical points, followed a clear structure (like STAR), or sounded rushed with filler words. Human mock interviews are expensive and hard to schedule repeatedly, while many AI tools fabricate vague praise or fake scores.
- **Target Users:** Final-year college students, freshers, bootcamp graduates, and early-to-mid-career software engineers preparing for technical and behavioural interviews.
- **Why It Matters:** Strong candidates often miss opportunities not from lack of skill, but from poor answer structure, missed requirements, or fast/unclear delivery under pressure.
- **Proposed Solution:** An integrated practice studio combining customizable mock interview setup, an animated AI interviewer with voice & typed fallback, client-side Voice Intelligence (WPM, fillers, pauses), in-memory PDF/DOCX resume & JD matching, a Practice-Only AI Copilot, and transparent rubric evaluations & PDF reports.
- **Key Differentiators:**
  1. **Honest AI Architecture:** Refuses to invent scores or responses when no AI key is configured (`503 AI_NOT_CONFIGURED`) and strictly separates **Verified Scores** from **Recommendations** and **Hackathon Demo Mode (`DEMO DATA`)**.
  2. **Voice + Content Dual Coaching:** Coaches both *what* you say (5 weighted rubric criteria + STAR) and *how* you speak (WPM, fillers per 100 words, natural pauses) without ever uploading raw microphone audio.
  3. **Practice-Only Copilot:** Gives non-spoiler hints and builds STAR/Coding/System Design outlines grounded in the candidate's real thoughts rather than acting as a covert live-interview cheating tool.

---

## 2. Problem & Solution (With Realistic Examples)

- **Problems Job Seekers Face:**
  1. *Blind spots in content:* A candidate asked *"How do you prevent API overload?"* talks for 2 minutes about Express routes but forgets rate limits and database indexing.
  2. *Unstructured storytelling:* When asked *"Tell me about a production bug you fixed,"* candidates jump straight to code details without setting Situation, Task, or Result.
  3. *Delivery habits under stress:* Speaking at 195+ WPM or repeating *"basically"* and *"like"* without realizing it.
  4. *Traditional mock interview limits:* Senior peers are rarely available on demand, and reading static Q&A blogs gives zero personalized feedback.
- **How InterviewIQ AI Helps:**
  - *Personalized AI Feedback:* Scores the submitted answer across **Relevance (25%)**, **Clarity (20%)**, **Depth (20%)**, **Structure (15%)**, and **Technical Accuracy (20%)**, highlights missing points (e.g., *"Graceful cache fallback"*), and checks STAR completeness on behavioural questions.
  - *Voice Intelligence:* Runs a 1-, 2-, or 3-minute speaking challenge and highlights filler phrases directly in the editable transcript alongside WPM zone guidelines (`130–170 WPM Comfortable`).

---

## 3. Verified Technology Stack

| Layer | Technologies Confirmed in Codebase |
| --- | --- |
| **Frontend UI** | React 19, Vite 8 (`vite.config.js` lazy routes & vendor splitting), Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion (`prefers-reduced-motion` aware), Lucide React |
| **Routing & Charts** | React Router DOM 7 (`BrowserRouter`, nested `DashboardLayout`), Recharts (Area, Bar, Line, Radar charts with empty states) |
| **HTTP & Browser APIs** | Axios (`apiClient.js` with `x-session-token` & safe `GET` retries), Web Speech API (`SpeechSynthesis` & `SpeechRecognition`), Web Audio API (`AnalyserNode`) |
| **Backend API** | Node.js v26.10.0 (ESM), Express 5, Zod request validation, Helmet, CORS, `express-rate-limit`, structured non-secret HTTP logger |
| **Document & PDF** | Multer (5 MB memory storage), `pdf-parse`, `mammoth` (DOCX), custom zero-dependency `%PDF-1.4` generator (`reportPdf.service.js`) |
| **Database** | MongoDB + Mongoose 8 (`InterviewRecord`, `VoiceSessionRecord`, `SystemHeartbeat` with indexes & upsert/startup hydration; in-memory fallback when unconfigured) |
| **AI Providers** | Provider-agnostic server adapter (`aiService.js`) supporting **OpenAI** (`gpt-4o-mini`), **Google Gemini** (`gemini-2.5-flash`), and **Anthropic** (`claude-3-5-haiku-latest`) |

---

## 4. System Architecture

```mermaid
flowchart LR
    U["Candidate / Judge (Browser)"] --> FE["React 19 + Vite Frontend<br/>(Router, Framer Motion, Recharts)"]
    U <-->|Mic Audio stays local| WA["Browser Web Audio &<br/>Web Speech APIs"]
    FE -->|Axios + x-session-token<br/>JSON / Multipart PDF-DOCX| API["Express 5 REST API<br/>(Helmet, CORS, Rate Limiter)"]
    API --> VAL["Middleware Layer<br/>(Zod Validation, 100KB Limit,<br/>Magic-Byte Upload Check, Auth Token)"]
    VAL --> SVC["Application Services<br/>(Interview, Evaluation, Analytics,<br/>Resume, Voice, Copilot, PDF Export)"]
    SVC -->|Write-through Sync &<br/>Startup Hydration| DB[("MongoDB Atlas / Local<br/>(In-memory fallback if unset)")]
    SVC -->|Server-side Key Only<br/>OpenAI / Gemini / Anthropic| AI["Configured AI Provider<br/>(503 AI_NOT_CONFIGURED if unset)"]
```

- **How Browser Speech & Frontend–Backend Communication Work:**
  - Microphone audio is processed locally inside the browser using `MicrophoneService` (`AudioContext` + `AnalyserNode`) for waveform bars and silence detection, and `SpeechRecognition` for live text transcription. **Raw audio never leaves the browser.**
  - Only validated JSON text (answers, derived WPM/filler/pause metrics, configurations) or in-memory PDF/DOCX uploads (max 5 MB, discarded after extraction) are sent over HTTPS/HTTP via Axios (`apiClient.js`) to the Express backend (`/api/*`).

---

## 5. Core Features & Honest Implementation Status

| Feature | Status | Details Verified |
| --- | --- | --- |
| **Interview Configuration (`/interview/setup`)** | Implemented | 12+ roles + Custom Role, experience, type, difficulty, duration, count, language, personality, JD & file checks (`POST /api/interviews/configure`). |
| **AI Interviewer Avatar (`/interview/room`)** | Implemented | 4 states (`Idle`, `Listening`, `Thinking`, `Speaking`) with Framer Motion & `prefers-reduced-motion` support. |
| **Voice Answers & Live Transcription** | Implemented (Browser-dependent) | Real-time mic waveform + `SpeechRecognition` in Chromium/Edge; instant editable typed-answer fallback anywhere. |
| **Answer Submission & Progress** | Implemented | Saves/updates answers (`POST /api/interviews/:id/answers`), `409` duplicate lock, `GET /progress`, unsaved-draft warning. |
| **AI Answer Evaluation & STAR Checker** | Implemented (Requires `AI_API_KEY`) | 5 weighted criteria calculated on backend + STAR (`Present`/`Weak`/`Missing`) for behavioural; returns `503 AI_NOT_CONFIGURED` when key is unset (verified via mock provider tests). |
| **Final Report, Analytics & PDF Export** | Implemented | Radar/bar/line charts from real saved scores only, improvement plan checklist, and `%PDF-1.4` download (`GET /report/pdf`). |
| **Resume Analyzer & JD Matcher (`/resume-analyzer`)** | Implemented (Facts rule-based; AI insights require `AI_API_KEY`) | In-memory PDF/DOCX parsing with `%PDF-` / ZIP signature validation, deterministic skill/project extraction + JD gap match, optional AI review. |
| **Resume-Based Question Generation** | Implemented (Requires `AI_API_KEY`) | Personalized questions & adaptive follow-ups grounded in extracted resume facts; returns `503` if unconfigured. |
| **Voice Intelligence (`/voice-coach`)** | Implemented | Live 1/2/3-min challenges, WPM bands, 8 filler words highlighted in transcript, pause timeline (`1200ms`/`2500ms`), `GET/POST /api/voice-analysis/*`. |
| **AI Practice Copilot (`/copilot` & Room Drawer)** | Implemented (Chat/Explain/Plan require `AI_API_KEY`; Builder & Verified Snapshot work offline) | Practice chat with non-spoiler hints, XSS-safe Markdown (`SafeMarkdown`), 4-framework Structure Builder, 12-topic Explainer, score-based recommendations. |
| **Database Persistence (MongoDB)** | Implemented (Requires `MONGODB_URI`) | Schemas, indexes, upsert sync, and startup hydration implemented; currently in-memory fallback locally because `MONGODB_URI` is unset. |
| **Hackathon Demo Mode (`/demo`)** | Implemented | Strictly isolated 4-step walkthrough labeled `DEMO DATA`; never pollutes real analytics. |

---

## 6. Pitches (1-Minute & 3-Minute)

### One-Minute Elevator Pitch
> "Hi judges, I built **InterviewIQ AI**, an AI mock interview and speaking coach designed to help students turn passive prep into structured confidence. Most candidates fail interviews not because they lack knowledge, but because they ramble, miss key rubric points, or speak too fast with filler words. InterviewIQ AI solves both sides: you configure a custom round by role, difficulty, and interviewer personality, practice answering aloud or via typed fallback, and get structured feedback across five weighted criteria plus STAR storytelling checks. At the same time, our browser-based Voice Intelligence engine measures your WPM pace, filler words, and pauses without ever uploading raw microphone audio. Everything runs on a React, Express, MongoDB, and multi-provider AI architecture—and for full honesty, it never fabricates AI scores when no provider key is set, while offering an isolated Demo Mode for walkthroughs. Thank you!"

### Three-Minute Pitch
> "Imagine you're a final-year computer science student preparing for your first MERN stack interview tomorrow. You read fifty blog posts, practice answers in your head, and feel ready—until the interviewer asks a system design question and you freeze, rush through at 195 words a minute, and forget to mention trade-offs or results.
>
> That's the gap **InterviewIQ AI** closes.
>
> First, our **Smart Configuration Engine** lets candidates choose their exact role, experience level, interview track—HR, Technical, Behavioural, Coding, or System Design—plus duration, language, and interviewer persona. Candidates can also upload their PDF or DOCX resume and paste a job description; our backend parses the resume in memory with strict file-signature checks, extracts real skills without inventing anything, and highlights matched versus missing skills.
>
> Second, inside the **AI Interview Room**, a lightweight animated AI orb guides the session through Idle, Listening, Thinking, and Speaking states using browser text-to-speech and live speech-to-text, with a seamless editable text fallback. Candidates also have an ethical **AI Practice Copilot** drawer right beside the editor where they can ask for non-spoiler hints or organize their thoughts with an interactive **STAR / Coding / System Design Structure Builder**.
>
> Third, our **Voice Intelligence & Speaking Coach** runs entirely in the browser via the Web Audio API to analyze speaking pace (WPM), detect common fillers like *um*, *like*, and *basically*, and track natural pauses—never storing raw audio on the server.
>
> Finally, every submitted answer can be evaluated server-side across five documented weights—Relevance 25%, Clarity 20%, Depth 20%, Structure 15%, Technical Accuracy 20%—summarized in an analytics dashboard and exported as a downloadable PDF report.
>
> Most importantly, InterviewIQ AI is engineered for **honesty and security**: API keys never touch the browser, unconfigured AI endpoints explicitly return `503 AI_NOT_CONFIGURED` instead of fake scores, and today I'll walk you through both the live application and our clearly labeled **Hackathon Demo Mode**."

---

## 7. Live 3–5 Minute Demo Script

1. **[0:00–0:35] Open `/` (Dashboard):** Introduce the problem and show the dark glassmorphic dashboard—point out how metrics honestly show `0` / `—` (zero fabricated progress) alongside `/system-health` badges.
2. **[0:35–1:40] Click `Hackathon Demo Mode` (`/demo`):**
   - Step 1: Show sample MERN configuration (`DEMO DATA`).
   - Step 2: Click **Idle → Listening → Thinking → Speaking** on the AI avatar and click **Play Sample Question Aloud** to demonstrate live browser SpeechSynthesis.
   - Step 3: Show the clearly labeled `DEMO DATA` evaluation score (`84.5/100`), 5 rubric bars, STAR breakdown, and copyable improved sample answer.
   - Step 4: Point out the Live AI Status honesty check, then click **Exit Demo Mode**.
3. **[1:40–2:50] Live Real Flow (`/interview/setup` → `/interview/room`):**
   - Configure a real **MERN Stack Developer · Technical · Medium** round (`POST /api/interviews/configure`) and enter the Interview Room.
   - Show questions loaded from `GET /api/questions` (labeled as structured demo bank), open **AI Practice Copilot → Structure Builder**, type quick bullet notes under *Definition* & *Example*, click **Insert Draft into Answer**, and click **Submit Answer** (`POST /api/interviews/:id/answers`).
   - *(If an `AI_API_KEY` is configured in `backend/.env`, click **Evaluate with AI** and show live rubric feedback; if unconfigured, show the honest `AI_NOT_CONFIGURED` banner instead of fake scores.)*
4. **[2:50–3:45] Voice Coach & Resume Analyzer (`/voice-coach` & `/resume-analyzer`):**
   - Run a brief 1-minute Speaking Challenge (or show live transcript/filler highlighting & WPM gauge) explaining why audio stays client-side.
   - Show Resume upload & JD gap matching (if sample PDF ready).
5. **[3:45–4:30] Reports & Health (`/interviews/history` → `/report` & `/system-health`):**
   - Open the newly submitted session in Interview History → Final Report → click **Download PDF**.
   - Finish on `/system-health` showing `/api/health`, `/api/health/database`, and `/api/health/ai` status and wrap up on the project's real-world impact.

---

## 8. 10-Slide Presentation Outline

1. **Slide 1 — Title:** *InterviewIQ AI — AI Mock Interview Coach* · Student Team Details · Stack Subtitle.
2. **Slide 2 — Problem Statement:** Why candidates underperform (content blind spots, missing STAR structure, fast/filler-heavy delivery, costly human mocks).
3. **Slide 3 — Proposed Solution:** End-to-end multimodal preparation loop (Configure → Speak/Write → Evaluate → Track Progress).
4. **Slide 4 — Core Features Overview:** Smart Setup, AI Avatar Room, Voice Coach, Resume/JD Matcher, Practice Copilot, PDF Reports, Honest Demo Mode.
5. **Slide 5 — System Architecture:** Clean Mermaid flow (Browser Web Audio/Speech + React/Vite → Express/Zod/Security → Services → MongoDB + OpenAI/Gemini/Anthropic).
6. **Slide 6 — Technology Stack:** React 19, Vite 8, Tailwind v4, Framer Motion, Recharts, Node/Express 5, MongoDB/Mongoose 8, Zod, PDF/DOCX parsers.
7. **Slide 7 — AI Evaluation & Rubric Workflow:** Weighted formula (`25/20/20/15/20`), STAR analyzer, schema validation, zero fabricated scores fallback.
8. **Slide 8 — Security, Privacy & Reliability:** Server-side keys, zero audio upload, magic-byte upload checks, XSS-safe Markdown, `x-session-token` ownership, rate limits.
9. **Slide 9 — Live Demo:** Guided 4-minute walkthrough (`/` → `/demo` → `/interview/room` → `/voice-coach` → `/report`).
10. **Slide 10 — Limitations, Future Scope & Conclusion:** Unconfigured external key note, future JWT user accounts & cloud persistence, Q&A invite.

---

## 9. 26 Judge Questions & Memorizable Answers

1. **What real problem are you solving?**
   *Students often practice alone without knowing what points they missed or how fast/unclearly they spoke. We give structured content feedback and speaking metrics in one place.*
2. **How is this different from just pasting answers into ChatGPT?**
   *General chat gives unstructured prose, invents praise, and doesn't track speaking speed, filler words, STAR completeness, resume skill gaps, or historical rubric charts.*
3. **Why did you build a separate Demo Mode?**
   *During live judging, API keys or internet speed can fail, and we refuse to show fake scores on the real dashboard. Demo Mode lets judges inspect the full experience clearly labeled as `DEMO DATA`.*
4. **Isn't an AI Copilot cheating during a real interview?**
   *No—our Copilot is built strictly for preparation: its Hint mode refuses to spoil complete answers, and we clearly position the app as a practice and learning studio, not covert live assessment aid.*
5. **Which AI models/providers do you support?**
   *OpenAI (`gpt-4o-mini`), Google Gemini (`gemini-2.5-flash`), and Anthropic (`claude-3-5-haiku-latest`) behind a single modular `aiService.js` adapter.*
6. **Why use a multi-provider adapter instead of hardcoding one SDK?**
   *It prevents vendor lock-in, lets us switch providers via a single environment variable (`AI_PROVIDER`), and makes testing with deterministic mock providers clean.*
7. **What happens if the AI key is missing or times out?**
   *Missing keys return HTTP `503 AI_NOT_CONFIGURED`; provider timeouts return `504 AI_PROVIDER_TIMEOUT`. We never silently substitute fake evaluation scores.*
8. **How do you prevent the AI from hallucinating or breaking your UI?**
   *Every AI JSON reply is parsed with `extractJsonObject`, checked against strict Zod schemas (returning `502 AI_MALFORMED_RESPONSE` if invalid), stripped of HTML/scripts, and rendered safely.*
9. **How is the overall evaluation score calculated?**
   *It's calculated deterministically on the backend using a fixed formula: Relevance 25% + Clarity 20% + Depth 20% + Structure 15% + Technical Accuracy 20%, rounded to one decimal place.*
10. **Do interviewer personalities change the evaluation scores?**
    *No. Personalities like Friendly Mentor or Strict Technical Interviewer only change question wording and tone; scoring weights stay identical and fair (verified by automated tests).*
11. **How does STAR method analysis work?**
    *Only on behavioural questions, the evaluator checks whether Situation, Task, Action, and Result are Present, Weak, or Missing with short explanations—without forcing STAR on coding/system-design questions.*
12. **How do you measure speaking speed and pauses?**
    *Using recognized word count over elapsed seconds for WPM, plus browser Web Audio API `AnalyserNode` volume thresholds (`1200ms` significant pause, `2500ms` long pause) to build a timeline.*
13. **Do you infer emotions, confidence, or accent penalties from voice?**
    *No. We explicitly avoid pseudoscientific emotion/personality inference and never penalize accents—metrics are coaching guidelines (`130–170 WPM`), not pass/fail grades.*
14. **Is microphone audio recorded or stored on your server?**
    *Never. All Web Audio and `SpeechRecognition` processing stays inside the browser; only user-approved derived metrics and editable transcripts are saved.*
15. **What happens if a user's browser doesn't support SpeechRecognition?**
    *`SpeechRecognitionService` detects lack of support gracefully and enables a full editable text workspace fallback so every user can still complete interviews.*
16. **How do you protect uploaded resumes against malicious files?**
    *Multer keeps uploads in memory (5 MB max), and `resumeParser.service.js` checks actual magic bytes (`%PDF-` or ZIP `PK` for `.docx`) plus rejects encrypted or corrupted files before parsing.*
17. **Do you permanently store user resumes?**
    *No—resumes are parsed in memory for extracted facts during the session, with a one-click Delete/Clear endpoint (`DELETE /api/resume/:analysisId`).*
18. **How are API keys protected?**
    *Keys live strictly in server-side `backend/.env`. We even run an automated frontend bundle test scanning every JS file in `frontend/dist/assets/` to prove `AI_API_KEY` and `MONGODB_URI` never leak.*
19. **How do you handle session privacy without full login?**
    *Configuring an interview generates a random `sessionToken` (`tok_<uuid>`) checked via `crypto.timingSafeEqual` on `x-session-token` for answers, evaluations, follow-ups, and PDF reports.*
20. **What are your database models and indexes?**
    *Three Mongoose models: `InterviewRecord` (unique `interviewId`, `updatedAt`, category/difficulty indexes), `VoiceSessionRecord` (unique `sessionId`, `updatedAt`), and `SystemHeartbeat`, with in-memory fallback when MongoDB is disconnected.*
21. **How does the frontend avoid duplicate answer or evaluation requests?**
    *Axios retries only idempotent `GET` requests on transient errors—never `POST`—and the backend enforces `409` concurrency locks on simultaneous answer saves and evaluations.*
22. **How do you prevent XSS attacks from AI Markdown output?**
    *Backend strips `<script>` and HTML tags, and our frontend `SafeMarkdown` component tokenizes Markdown into pure React JSX elements without `dangerouslySetInnerHTML`.*
23. **How is the frontend optimized for performance?**
    *All 14 route pages load lazily with `React.lazy` + `Suspense`, Vite splits vendor chunks (`vendor-react`, `vendor-motion`, `vendor-icons`, `vendor-charts`), and `MediaStream`/`AudioContext` clean up on unmount.*
24. **How do you handle rate limiting and oversized requests?**
    *Global `express-rate-limit` (100 req/15m) plus stricter AI/upload limits (25 req/15m), Helmet security headers, strict CORS allowlist, and a 100 KB Express JSON limit.*
25. **What happens during a server crash or restart on cloud hosts?**
    *`server.js` configures reverse-proxy timeouts (`keepAliveTimeout = 65s`) and graceful `SIGINT`/`SIGTERM` shutdown, and re-hydrates persisted sessions from MongoDB on startup.*
26. **What is the biggest limitation and your next step after the hackathon?**
    *Full user authentication (JWT/OAuth) for multi-tenant accounts and running automated Chromium + `axe-core` E2E browser CI tests are our immediate post-hackathon priorities.*

---

## 10. Beginner-Friendly Technical Notes (With Codebase Examples)

- **Frontend/Backend Communication & REST APIs:** React components call clean wrappers (`frontend/src/services/*.js`) powered by a central Axios instance (`apiClient.js`) pointing to `VITE_API_BASE_URL`—keeping URLs, timeouts, `x-session-token`, and error messages consistent.
- **MongoDB & In-Memory Fallback:** `database.js` connects with connection pooling when `MONGODB_URI` exists; `interviewSession.service.js` writes through via `findOneAndUpdate(..., { upsert: true })` and falls back to an in-memory `Map` locally so judges can run demos immediately.
- **AI Provider Integration & Prompt Engineering:** `aiService.js` swaps between OpenAI, Gemini, and Anthropic; services like `aiEvaluation.service.js` instruct the AI to return strict JSON (`temperature: 0.2`) and validate every score (`0–100`) before computing the final weighted score server-side.
- **Security (Validation, Rate Limiting, XSS, Key Safety):** Every route validates `params`, `query`, and `body` via Zod middleware (`validateRequest.js`) before controllers run; `rateLimiter.js` throttles heavy AI calls; `SafeMarkdown.jsx` prevents HTML injection; `backend/.env` keeps keys off the browser.

---

## 11. Known Limitations & Final Presentation Checklist

- **Known Limitations:**
  - Local environment has `AI_API_KEY` and `MONGODB_URI` unset (live LLM evaluation & MongoDB persistence require configuring `.env`).
  - Temporary `sessionStorage` ownership tokens rather than full multi-user account authentication.
  - Web Speech API (`SpeechRecognition`) varies by browser (Chromium desktop recommended; typed fallback always works).
  - Live automated Chromium / `axe-core` tests were not executed in-host; manual visual verification in Chrome is advised before presenting.
- **Pre-Demo Presentation Checklist:**
  1. Confirm backend is running (`cd backend; npm.cmd run dev` or running daemon on port `5000`) and verify `GET http://localhost:5000/api/health` returns `200 OK`.
  2. Start frontend (`cd frontend; npm.cmd run dev`) and open `http://localhost:5173` in Chrome/Edge.
  3. Decide whether to showcase **Demo Mode (`/demo`)** or **Live AI Mode** (if Live AI, verify `GET http://localhost:5000/api/health/ai` returns `200`).
  4. Have one clean sample `.pdf` resume ready in your Documents folder if demonstrating Resume Analyzer.
  5. Test browser microphone permission once before going on stage (or use the editable text editor fallback cleanly).
