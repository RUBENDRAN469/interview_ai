# InterviewIQ AI — REST API Reference

**Base URL (Local):** `http://localhost:5000`  
**API Prefix:** `/api`  
**Response Envelope:**
- Success: `{ "success": true, "message": "...", "data": { ... }, "timestamp": "..." }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] }, "timestamp": "..." }`

---

## Global Security, Rate Limits & Ownership Headers

- **Rate Limits:**
  - Global `/api/*`: `100` requests per `900000ms` (15 minutes) via `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` (`429 RATE_LIMIT_EXCEEDED`).
  - Heavy AI & Upload routes (`/evaluate`, `/generate-questions`, `/follow-up`, `/resume/analyze`, `/resume/match-job`, `/voice-analysis/sessions*`, `/copilot/chat`, `/copilot/explain`, `/copilot/answer-plan`): `25` requests per 15 minutes (`429 EVALUATION_RATE_LIMIT_EXCEEDED`).
- **Temporary Session Ownership (`x-session-token`):** `POST /api/interviews/configure` issues a `sessionToken` (`tok_<uuid>`). Subsequent requests to `/api/interviews/:interviewId/*` validate `x-session-token` via `crypto.timingSafeEqual` (`403 SESSION_ACCESS_DENIED` on mismatch).
- **Standard Error Codes:** `400 VALIDATION_ERROR` / `INVALID_JSON`, `403 CORS_ORIGIN_DENIED` / `SESSION_ACCESS_DENIED`, `404 ROUTE_NOT_FOUND` / `INTERVIEW_NOT_FOUND` / `ANSWER_NOT_FOUND`, `409 ANSWER_SUBMISSION_IN_PROGRESS` / `EVALUATION_IN_PROGRESS`, `413 PAYLOAD_TOO_LARGE`, `422 EMPTY_RESUME_TEXT`, `502 AI_MALFORMED_RESPONSE` / `AI_PROVIDER_AUTH_FAILED`, `503 AI_NOT_CONFIGURED`, `504 AI_PROVIDER_TIMEOUT`.

---

## 1. System & Health Endpoints

### `GET /api`
- **Purpose:** Returns API metadata, supported endpoint catalog, active security posture, and AI adapter status.
- **Response (`200`):** `{ name, version, milestone, environment, endpoints[], security: { helmet, corsConfigured, rateLimit }, ai: { provider, configured, isolated, model, message } }`.

### `GET /api/health`
- **Query Params:** `verbose` (`true` | `false`, optional).
- **Response (`200`):** `{ status: "healthy", service, environment, uptimeSeconds, nodeVersion, ai }` (+ `system: { platform, arch, cpuCount, memoryMb }` when `verbose=true`).

### `GET /api/health/database`
- **Purpose:** Reports live Mongoose connection readiness and executes a MongoDB `admin().ping()` check.
- **Response:** `200` when connected (`{ configured: true, connected: true, pingOk: true, pingLatencyMs, databaseName }`); `503` when unconfigured or disconnected (`{ configured, connected: false, state, message }`).

### `GET /api/health/ai`
- **Purpose:** Reports configured AI provider readiness without exposing `AI_API_KEY`.
- **Response:** `200` when configured; `503 AI_NOT_CONFIGURED` when unconfigured (`{ configured, provider, model, isolated, timeoutMs, supportedProviders, status, message }`).

---

## 2. Interview Configuration, Questions & Session Endpoints

### `POST /api/interviews/configure`
- **Purpose:** Validates and registers an interview configuration and returns a temporary `sessionToken`.
- **Body (Zod `configureInterviewSchema`):**
  - `role` (2–80 chars, cannot be literal `"Custom Role"`)
  - `experience`: `'Fresher' | 'Junior' | 'Intermediate' | 'Senior'`
  - `interviewType`: `'HR' | 'Technical' | 'Behavioural' | 'Coding' | 'System Design' | 'Mixed'`
  - `difficulty`: `'Easy' | 'Medium' | 'Hard' | 'Expert'`
  - `duration`: `10 | 20 | 30 | 45`
  - `questionCount`: `5 | 10 | 15 | 20`
  - `language`: `'English' | 'Tamil' | 'Hindi'`
  - `personality`: `'Friendly Mentor' | 'Professional Recruiter' | 'Strict Technical Interviewer' | 'Supportive Coach' | 'Friendly' | 'Professional' | 'Strict'`
  - `jobDescription` (optional, max 4000 chars), `resume` (optional `{ fileName, fileSizeBytes <= 5MB, mimeType }`)
- **Response (`201`):** `{ configurationId, sessionToken, temporarySession: true, configuration }`.

### `GET /api/questions`
- **Purpose:** Loads structured demo interview questions filtered by category, role, difficulty, and count (explicitly labeled as demo content).
- **Query Params:** `category` (default `Technical`), `difficulty` (optional), `role` (max 80 chars), `count` (`1–20`, default `5`).
- **Response (`200`):** `{ isDemoContent: true, aiGenerated: false, questions: [{ id, number, category, difficulty, prompt, hint }] }`.

### `GET /api/interviews/sessions`
- **Query Params:** `page` (`1–1000`, default `1`), `limit` (`1–50`, default `20`).
- **Response (`200`):** `{ temporarySession: true, authenticated: false, sessions[], pagination: { page, limit, totalItems, totalPages, hasMore } }`.

### `POST /api/interviews/:interviewId/answers`
- **Headers:** Optional `x-session-token` (required if session registered with token).
- **Params:** `interviewId` (`/^[a-zA-Z0-9_-]{4,80}$/`).
- **Body:** `{ questionId, questionNumber (1-50), questionPrompt (1-1000 chars), category? (INTERVIEW_TYPES + Resume-Based/Project-Related/Scenario-Based), role?, experience?, difficulty?, answerText (1-10000 chars), inputMethod ('voice'|'text'|'mixed'), recordingDurationSeconds (0-3600), totalQuestions? }`.
- **Response:** `201` on new answer / `200` on edit (`{ isUpdate, answer, progress }`). Returns `409 ANSWER_SUBMISSION_IN_PROGRESS` on concurrent duplicate save.

### `GET /api/interviews/:interviewId/progress`
- **Headers:** `x-session-token` (when session owns a token).
- **Query Params:** `totalQuestions?` (`1–50`).
- **Response (`200`):** `{ interviewId, totalQuestions, completedCount, remainingCount, progressPercent, isComplete, completedQuestionIds[], answers[] }`.

### `POST /api/interviews/generate-questions` *(Rate Limited)*
- **Purpose:** Uses the configured AI provider to generate personalized questions from role, JD, and extracted resume facts.
- **Body:** `{ role, experience, interviewType, difficulty, questionCount (1-20), language, personality, jobDescription?, analysisId?, resumeAnalysis? }`.
- **Response:** `200` (`{ questions[], languageSupported, fallbackLanguageNotice }`) or `503 AI_NOT_CONFIGURED`.

### `POST /api/interviews/:interviewId/follow-up` *(Rate Limited)*
- **Headers:** `x-session-token`.
- **Body:** `{ questionPrompt, answerText, previousQuestions[], currentQuestionNumber, totalQuestions, remainingMinutes, role?, experience?, category?, difficulty?, language?, personality? }`.
- **Response:** `200` (`{ shouldAskFollowUp, followUpQuestion, difficultyAdjustment, reason }`) or `503 AI_NOT_CONFIGURED`.

---

## 3. AI Answer Evaluation & Report Endpoints

### `POST /api/interviews/:interviewId/answers/:answerId/evaluate` *(Rate Limited)*
- **Headers:** `x-session-token`.
- **Body:** Optional `{ role?, experience?, category?, difficulty?, language?, personality?, forceReevaluate? }`.
- **Scoring Formula:** `(Relevance * 0.25) + (Clarity * 0.20) + (Depth * 0.20) + (Structure * 0.15) + (Technical Accuracy * 0.20)`, rounded to 1 decimal place. Returns `starAnalysis` on `Behavioural` questions only.
- **Response:** `201` on fresh evaluation / `200` (`cached: true`) if already evaluated; `409 EVALUATION_IN_PROGRESS` on concurrent requests; `503 AI_NOT_CONFIGURED` if no key set.

### `GET /api/interviews/:interviewId/evaluations` & `GET /api/interviews/:interviewId/evaluations/:evaluationId`
- **Headers:** `x-session-token`.
- **Response (`200`):** Session evaluation summary and per-question feedback payloads (`404` if missing).

### `GET /api/interviews/:interviewId/report`
- **Headers:** `x-session-token`.
- **Response (`200`):** Complete session metrics, `categoryAverages`, `questionReports[]`, `isIncompleteReport`, and `improvementPlan` (`shareableLinkEnabled: false`).

### `GET /api/interviews/:interviewId/report/pdf`
- **Headers:** `x-session-token`.
- **Response (`200`):** Binary `application/pdf` attachment (`Content-Disposition: attachment; filename="InterviewIQ-Report-<id>.pdf"`).

---

## 4. Analytics & Improvement Plan Endpoints

### `GET /api/analytics/overview`
- **Query Params:** `range` (`7d|30d|90d|all`), `category` (`all|HR|Technical|Behavioural|Coding|System Design|Mixed`), `difficulty` (`all|Easy|Medium|Hard|Expert`).
- **Response (`200`):** Real-data KPIs (`totalInterviews`, `averageInterviewScore`, `bestInterviewScore`, `totalPracticeMinutes`, `improvementTrend`, `recentActivity[]`).

### `GET /api/analytics/performance`
- **Query Params:** Same filters (`range`, `category`, `difficulty`).
- **Response (`200`):** `categoryAverages[]`, `strongestCategory`, `weakestCategory`, `radarData[]`, `progressionSeries[]`, `interviewCategoryBreakdown[]`, `trendSummary`.

### `GET /api/analytics/improvement-plan`
- **Query Params:** Same filters.
- **Response (`200`):** `topPriorities[]`, `recommendedTopics[]`, `practiceActivities[]`, `weeklyGoals[]`, `recommendedNextInterviewType`, `progressSummary`.

### `PATCH /api/analytics/improvement-plan/activities/:activityId`
- **Body:** `{ completed: boolean }`.
- **Response (`200`):** Updates activity completion and returns refreshed `plan`.

---

## 5. Resume Analyzer & Job Matcher Endpoints

### `POST /api/resume/analyze` *(Rate Limited)*
- **Content-Type:** `multipart/form-data` (field name `resume`: `.pdf` or `.docx`, max `5 MB`, optional text field `targetRole`).
- **Response (`200`):** `{ analysisId, fileMetadata, extractedFacts: { technicalSkills, programmingLanguages, frameworks, tools, softSkills, projects, education, certifications, workExperience, achievements }, completenessScore, aiReview }` (`400` on corrupted/encrypted/wrong-extension files, `422` on empty image-only resumes).

### `DELETE /api/resume/:analysisId`
- **Response (`200`):** Clears temporary parsed resume context from memory.

### `POST /api/resume/match-job` *(Rate Limited)*
- **Body:** `{ analysisId?, targetRole?, jobDescription (20-6000 chars), resumeFacts?, resumeText? }`.
- **Response (`200`):** `{ matchedSkills[], partiallyMatchedSkills[], missingSkills[], requiredTechnologies[], preparationTopics[], advisoryNotice }`.

---

## 6. Voice Intelligence Endpoints

### `POST /api/voice-analysis/sessions` *(Rate Limited)*
- **Body:** `{ mode ('practice'|'interview'), prompt (5-1000 chars), targetDurationSeconds (30-3600), interviewId?, language?, thresholds? }`.
- **Response (`201`):** Created voice session metadata (`rawAudioStored: false`).

### `POST /api/voice-analysis/sessions/:sessionId/results` *(Rate Limited)*
- **Body (`.strict()`):** Derived metrics only (`transcript`, `totalDurationSeconds`, `speakingDurationSeconds`, `silenceDurationSeconds`, `totalWords`, `wpm`, `wpmSamples[]`, `wpmVariation`, `totalFillerCount`, `fillerFrequencyPer100Words`, `fillerBreakdown[]`, `significantPauses`, `longPauses`, `averagePauseDurationSeconds`, `pauseTimeline[]`). Unknown keys or `rawAudio`/`audioBlob`/`audioBase64` fields are strictly rejected (`400`).
- **Response (`200`):** Saved session metrics + rule-based or AI-assisted `coachReport`.

### `GET /api/voice-analysis/sessions` | `GET /api/voice-analysis/sessions/:sessionId` | `GET /api/voice-analysis/overview`
- **Query Params (`/sessions`):** `page` (`1–1000`), `limit` (`1–50`).
- **Response (`200`):** Paginated voice practice history, individual session report, or aggregated speaking averages (`hasData: false` when empty).

---

## 7. AI Interview Copilot Endpoints

### `POST /api/copilot/chat` *(Rate Limited)*
- **Body:** `{ mode ('explain_question'|'hint'|'explain_concept'|'approach'|'examples'|'key_topics'|'follow_up'), message (2-1500 chars), questionContext?, history? }`.
- **Response:** `200` (`{ mode, replyMarkdown, keyTopics[], hintsWithoutSpoilers[], followUpPrompts[], practiceOnlyNotice }`) or `503 AI_NOT_CONFIGURED`.

### `POST /api/copilot/explain` *(Rate Limited)*
- **Body:** `{ topic (1-120 chars), questionContext?, role?, level ('Beginner'|'Intermediate'|'Advanced') }`.
- **Response:** `200` (`{ topic, level, simpleExplanation, detailedExplanation, realWorldExample, commonInterviewQuestions[], importantConcepts[], commonMistakes[], followUpPracticeQuestions[] }`) or `503 AI_NOT_CONFIGURED`.

### `POST /api/copilot/answer-plan` *(Rate Limited)*
- **Body:** `{ questionPrompt (5-1000 chars), questionCategory?, framework ('auto'|'star'|'technical'|'coding'|'system_design'), role?, experience?, candidateNotes? }`.
- **Response:** `200` (`{ framework, frameworkLabel, sections[4], pitfallsToAvoid[], integrityNote }`) or `503 AI_NOT_CONFIGURED`.

### `GET /api/copilot/recommendations`
- **Query Params:** `range` (`7d|30d|90d|all`), `category`.
- **Response (`200`):** Always separates verified performance (`verifiedPerformance`) from study plan (`learningPlan`) and `practiceProgress`, clearly tagging `recommendationSource` (`'ai-assisted' | 'rule-based' | 'rule-based-fallback' | 'none'`).
