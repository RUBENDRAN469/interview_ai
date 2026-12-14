# InterviewIQ AI — Production Deployment Guide

This guide covers deploying **InterviewIQ AI** safely using **Vercel** (Frontend SPA), **Render** or **Railway** (Express Backend API), and **MongoDB Atlas** (Database), without exposing secrets or inventing mock fallbacks.

> **Important:** Do not deploy or push `.env` files. All secrets (`MONGODB_URI`, `AI_API_KEY`) must be entered exclusively inside your hosting provider's encrypted environment variable dashboard.

---

## 1. Production Architecture Overview

```text
Browser (HTTPS)
  ├──► Vercel (Frontend: React 19 + Vite static dist/)
  │      └── VITE_API_BASE_URL ──► Render / Railway (Backend: Node.js + Express 5)
  │                                   ├──► MongoDB Atlas (MONGODB_URI)
  │                                   └──► Configured AI Provider (OpenAI / Gemini / Anthropic)
```

---

## 2. Step 1 — Database Setup (MongoDB Atlas)

1. Sign in to **MongoDB Atlas** and create a cluster (shared M0 free tier works for hackathons/demos; dedicated cluster recommended for sustained traffic).
2. Create a database user with **readWrite** permissions limited to the `interviewiq_ai` database.
3. Under **Network Access**, allow your Render/Railway outbound IP ranges (or temporary `0.0.0.0/0` only if your host uses dynamic IPs, alongside strong credentials).
4. Copy the SRV connection string (keep `<password>` out of Git):
   ```text
   mongodb+srv://<db_user>:<db_password>@<cluster-host>/interviewiq_ai?retryWrites=true&w=majority
   ```
5. Enable automated snapshots / Point-in-Time Recovery in Atlas before accepting real user traffic.

**Automatic Indexing & Hydration:** On startup, Mongoose schemas (`InterviewRecord`, `VoiceSessionRecord`, `SystemHeartbeat`) register indexes automatically and `backend/src/server.js` hydrates existing records into memory.

---

## 3. Step 2 — Backend Deployment (Render or Railway)

### Option A: Render (via Blueprint [`render.yaml`](../render.yaml))

1. Push the repository to GitHub (verifying `.env` is excluded by `.gitignore`).
2. In Render, choose **New + -> Blueprint** and select the repository (`render.yaml` sets `rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
3. Populate the synced/secret environment variables in Render:

| Variable | Recommended Value | Required |
| --- | --- | --- |
| `NODE_ENV` | `production` | Yes |
| `PORT` | `5000` (or platform-injected `PORT`) | Yes |
| `MONGODB_URI` | Your MongoDB Atlas SRV URI | Recommended |
| `MONGODB_DB_NAME` | `interviewiq_ai` | Yes |
| `CORS_ORIGIN` | `https://your-vercel-domain.vercel.app` (no trailing slash) | Yes |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Optional |
| `RATE_LIMIT_MAX` | `100` | Optional |
| `AI_PROVIDER` | `openai`, `gemini`, or `anthropic` (or `unconfigured`) | Optional |
| `AI_MODEL` | e.g. `gpt-4o-mini`, `gemini-2.5-flash`, `claude-3-5-haiku-latest` | If AI enabled |
| `AI_API_KEY` | Your server-side provider API key | If AI enabled |
| `AI_TIMEOUT_MS` | `15000` | Optional |

### Option B: Railway

1. Create a new Railway service from your GitHub repository.
2. Set the service **Root Directory** to `backend`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start` (runs `node src/server.js`).
4. Set Healthcheck Path to `/api/health`.
5. Configure the exact environment variables listed above.

### Production Runtime Safeguards Already Built In
- `server.js` sets `keepAliveTimeout = 65000` and `headersTimeout = 66000` to avoid `502` socket race errors behind reverse proxies.
- `SIGINT`/`SIGTERM` handlers close the HTTP server and disconnect Mongoose gracefully within `8000ms`.
- `getProductionConfigWarnings()` logs startup warnings if `CORS_ORIGIN` still points to `localhost`, `MONGODB_URI` is empty, or `AI_API_KEY` is unset.
- `errorHandler.js` omits stack traces and internal request paths whenever `NODE_ENV=production`.

---

## 4. Step 3 — Frontend Deployment (Vercel)

1. In **Vercel**, import your GitHub repository.
2. Configure **Project Settings**:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Frontend Environment Variable:
   - `VITE_API_BASE_URL` = `https://your-backend-service.onrender.com` (no trailing slash).
4. Deploy. Static caching, security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`), and React Router SPA fallback (`/* -> /index.html`) are configured in [`frontend/vercel.json`](../frontend/vercel.json) (and [`frontend/public/_redirects`](../frontend/public/_redirects) for Netlify/Cloudflare Pages compatibility).
5. After Vercel assigns your production URL (e.g. `https://interviewiq-ai.vercel.app`), return to Render/Railway and update `CORS_ORIGIN` to match that exact `https://` origin, then redeploy/restart the backend.

---

## 5. Step 4 — Post-Deployment Health Verification

Check these endpoints immediately after deployment:

1. **API Root Metadata (`200 OK`):**
   ```text
   GET https://<your-backend-domain>/api
   ```
2. **Backend Service Health (`200 OK`):**
   ```text
   GET https://<your-backend-domain>/api/health
   ```
3. **Database Connectivity (`200 OK` when `MONGODB_URI` is valid):**
   ```text
   GET https://<your-backend-domain>/api/health/database
   ```
   Confirm `"connected": true` and `"pingOk": true`.
4. **AI Provider Readiness (`200 OK` when key is set; `503 AI_NOT_CONFIGURED` if omitted):**
   ```text
   GET https://<your-backend-domain>/api/health/ai
   ```
5. **Frontend Live Telemetry Check:**
   Open `https://<your-vercel-domain>/system-health` in a browser and confirm **API Root**, **Service Health**, **Database**, and **AI Provider** cards show live status with no CORS errors in DevTools Console.

---

## 6. Rollback & Known Production Security Considerations

- **Rollback Procedure:** Both Vercel and Render/Railway support instant one-click rollback to a previous deployment commit. Keep Mongoose schema updates additive so rolled-back backend versions continue reading existing documents cleanly alongside Atlas snapshots.
- **Session Model Limitation:** InterviewIQ AI currently uses temporary per-session ownership tokens (`x-session-token` stored in browser `sessionStorage`) rather than full multi-tenant user login/JWT accounts. Workspace list endpoints (`/api/interviews/sessions`, `/api/analytics/*`) are scoped for single-workspace demo or personal practice deployments until full authentication is added.
- **HTTPS Requirement:** Browser microphone capture (`getUserMedia`) and `SpeechRecognition` require HTTPS in production (automatically provided by Vercel).
