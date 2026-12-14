# InterviewIQ AI — User Guide

Welcome to **InterviewIQ AI**, an AI-powered interview practice, speaking intelligence, resume matching, and feedback platform. This guide explains how to use each feature in simple, clear steps.

---

## 1. Navigating the Dashboard (`/`)

- **Sidebar & Mobile Menu:** Use the left sidebar (on desktop/tablet) or the bottom navigation / menu drawer (on mobile) to switch between **Dashboard**, **New Interview**, **Interview History**, **Performance Analytics**, **Resume Analyzer**, **Practice Library**, **AI Copilot**, **Voice Coach**, **System Health**, and **Settings**.
- **Honest KPI Cards:** Dashboard counters (*Total Interviews*, *Average Score*, *Best Score*, *Practice Time*, *Improvement Trend*) display `0` or `—` until you submit and evaluate real interview answers.
- **Hackathon Demo Mode Banner:** Click **Hackathon Demo Mode** (or visit `/demo`) anytime if you want a guided tour with clearly labeled `DEMO DATA` without affecting your real statistics.

---

## 2. Configuring a New Interview (`/interview/setup`)

1. **Select Target Role:** Pick from 12+ technical/product presets (such as *MERN Stack Developer*, *Frontend Developer*, *Backend Developer*, *Data Analyst*, *DevOps Engineer*) or choose **Custom Role** and type your exact title.
2. **Choose Experience Level & Round:** Select seniority (*Fresher* through *Senior*) and interview type (*HR*, *Technical*, *Behavioural*, *Coding*, *System Design*, or *Mixed*).
3. **Set Difficulty & Preferences:** Pick difficulty (*Easy*–*Expert*), duration (`10`–`45` min), question count (`5`–`20`), language (*English*, *Tamil*, *Hindi*), and **AI Interviewer Personality** (*Friendly Mentor*, *Professional Recruiter*, *Strict Technical Interviewer*, or *Supportive Coach*).
4. **Optional Resume & Job Description:** Attach a `.pdf` or `.docx` resume (up to 5 MB) and paste a job description to tailor practice context.
5. Review the live **Configuration Summary** card and click **Start Mock Interview** to enter `/interview/room`.

---

## 3. Completing an Interview (`/interview/room`)

- **AI Interviewer Avatar & Speech:** The center orb animates across **Idle**, **Listening**, **Thinking**, and **Speaking** states. Use **Play Question**, **Pause/Resume**, **Replay**, or **Mute** to control browser Text-to-Speech.
- **Answering with Voice or Text:**
  - Click **Start Recording** and grant browser microphone access (recommended in Chrome/Edge on desktop) to stream live speech transcription alongside the audio visualizer.
  - If your browser does not support Web Speech API or you prefer typing, type or edit directly inside the **Answer Workspace** textarea.
- **Submitting & Navigation:** Click **Submit Answer** when ready (empty answers are blocked). You can move between questions with **Previous** / **Next**; submitted answers stay saved, and leaving with an unsaved draft shows a warning prompt.
- **Adaptive Follow-Ups:** When live AI is configured, you may receive an optional follow-up prompt after answering, which you can either answer or skip cleanly.

---

## 4. Understanding Evaluation Scores & STAR Feedback

When a server-side AI provider is configured, clicking **Evaluate Answer** scores your submission from `0` to `100` using this transparent weighted formula:

- **Relevance (25%)** — Directly answers the prompt.
- **Clarity (20%)** — Clear and easy to follow.
- **Depth (20%)** — Concrete examples, edge cases, or implementation detail.
- **Structure (15%)** — Logical flow from opening to conclusion.
- **Technical Accuracy (20%)** — Correct engineering reasoning *(for non-technical rounds, reflects reasoning quality)*.

For **Behavioural** questions, the evaluator also runs a **STAR Method Check** showing whether **Situation**, **Task**, **Action**, and **Result** are `Present`, `Weak`, or `Missing`.

> If no backend AI key is configured, InterviewIQ AI displays an honest **AI Not Configured (`503`)** message instead of generating fake scores.

---

## 5. Reading Final Reports & Downloading PDFs (`/interviews/:id/report`)

1. After finishing an interview, open **View Final Report** (or revisit any past round from **Interview History** at `/interviews/history`).
2. Review overall score, answered/skipped counts, category score bars, strongest/weakest areas, question-by-question feedback, and personalized improvement recommendations.
3. Click **Download PDF** to save an offline PDF summary, or **Print Report** for a clean print-formatted layout.

---

## 6. Performance Analytics & Improvement Plans (`/analytics`)

- Filter your real saved history by timeframe (**7 days**, **30 days**, **90 days**, **All time**), interview category, and difficulty.
- Inspect the **Skill Radar Chart**, **Score Progression Line Chart**, and **Category Breakdown Bar Chart**.
- Check off completed tasks inside the **Personalized Improvement Plan** to track study progress.

---

## 7. Analyzing Your Resume & Matching Jobs (`/resume-analyzer`)

1. Drag and drop (or select) a `.pdf` or `.docx` file under **5 MB**. Encrypted, corrupted, or empty image-only scans are safely rejected with clear messages.
2. Review extracted facts (*Technical Skills*, *Programming Languages*, *Frameworks*, *Tools*, *Projects*, *Education*, *Certifications*) separately from optional AI review suggestions.
3. Paste a **Job Description** and click **Analyze Job Match** to see *Matched*, *Partially Matched*, and *Missing Skills* plus suggested prep topics.
4. Click **Generate Resume-Based Questions** (when AI is configured) to preview tailored questions before launching a session, or click **Remove Resume** to clear temporary server memory immediately.

---

## 8. Voice Intelligence & Speaking Practice (`/voice-coach`)

1. Choose a **1-minute**, **2-minute**, or **3-minute** speaking drill and a practice prompt.
2. Click **Start Recording** and speak naturally. Microphone audio stays completely inside your browser and is never uploaded.
3. Review real-time **Words Per Minute (WPM)** coaching bands (*Comfortable coaching guideline: 130–170 WPM*), highlighted **filler words** (*um*, *uh*, *like*, *actually*, *basically*, *you know*, *i mean*, *so*), and **Pause & Silence Timeline**.
4. Save the derived metrics to compare progress across practice sessions over time.

---

## 9. Using the Practice-Only AI Copilot (`/copilot` & Room Drawer)

> Designed strictly as an ethical learning and practice assistant—not a hidden live-interview aid.

- **Copilot Chat:** Ask **Explain Question**, **Hint Without Spoilers**, **Answering Approach**, **Key Topics**, or **Learning Example** (requires configured AI key).
- **Answer Structure Builder:** Organize your own notes cleanly using **STAR**, **Technical**, **Coding**, or **System Design** sections and insert your outline directly into the Answer Workspace—works even without an AI key.
- **Technical Concept Explainer:** Type any topic (e.g., *React Hooks*, *MongoDB Indexing*, *REST APIs*) for structured explanations, mistakes to avoid, and practice questions.
- **Personalized Learning Recommendations:** Combines your verified analytics data with AI or clearly labeled rule-based study tasks.
