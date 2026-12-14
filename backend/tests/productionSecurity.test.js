import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { InterviewRecord, SystemHeartbeat } from '../src/models/index.js'
import { aiService } from '../src/services/ai/aiService.js'
import { clearSessionStoreForTesting } from '../src/services/interviewSession.service.js'
import { clearVoiceSessionsForTesting } from '../src/services/voiceAnalysis.service.js'

function createSamplePdf() {
  const ops = [
    'BT',
    '/F1 10 Tf 1 0 0 1 48 740 Tm (Jordan Dev - MERN Stack Developer) Tj',
    '/F1 10 Tf 1 0 0 1 48 720 Tm (Skills: JavaScript, React, Node.js, Express, MongoDB) Tj',
    '/F1 10 Tf 1 0 0 1 48 700 Tm (Projects: Built InterviewIQ AI platform) Tj',
    'ET',
  ].join('\n')
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [4 0 R] /Count 1 >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>',
    `<< /Length ${Buffer.byteLength(ops, 'ascii')} >>\nstream\n${ops}\nendstream`,
  ]
  const chunks = ['%PDF-1.4\n']
  const offsets = [0]
  for (let i = 0; i < objs.length; i += 1) {
    offsets.push(chunks.reduce((s, p) => s + Buffer.byteLength(p, 'ascii'), 0))
    chunks.push(`${i + 1} 0 obj\n${objs[i]}\nendobj\n`)
  }
  const xrefStart = chunks.reduce((s, p) => s + Buffer.byteLength(p, 'ascii'), 0)
  const xref = ['xref\n0 6\n', '0000000000 65535 f \n']
  for (let i = 1; i <= 5; i += 1) {
    xref.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  chunks.push(xref.join(''))
  chunks.push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`)
  return Buffer.from(chunks.join(''), 'ascii')
}

describe('Milestone 10 - Security Audit, Pagination & Full User Workflow', () => {
  let server
  let baseUrl

  before(async () => {
    const app = createApp()
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address()
        baseUrl = `http://127.0.0.1:${addr.port}`
        resolve()
      })
    })
  })

  after(async () => {
    aiService.resetProvider()
    clearSessionStoreForTesting()
    clearVoiceSessionsForTesting()
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  beforeEach(() => {
    clearSessionStoreForTesting()
    clearVoiceSessionsForTesting()
    aiService.resetProvider()
  })

  it('enforces session ownership token when x-session-token header is mismatched', async () => {
    const cfgRes = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'MERN Stack Developer',
        experience: 'Fresher',
        interviewType: 'Technical',
        difficulty: 'Medium',
        duration: 20,
        questionCount: 5,
        language: 'English',
        personality: 'Professional Recruiter',
      }),
    })
    assert.equal(cfgRes.status, 201)
    const { configurationId, sessionToken } = (await cfgRes.json()).data
    assert.ok(sessionToken.startsWith('tok_'))

    // Wrong token blocked with 403
    const badRes = await fetch(
      `${baseUrl}/api/interviews/${configurationId}/answers`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': 'tok_wrong_token',
        },
        body: JSON.stringify({
          questionId: 'tech-01',
          questionNumber: 1,
          questionPrompt: 'Explain middleware.',
          answerText: 'Middleware handles request pipeline.',
        }),
      }
    )
    assert.equal(badRes.status, 403)
    assert.equal((await badRes.json()).error.code, 'SESSION_ACCESS_DENIED')

    // Valid token succeeds
    const goodRes = await fetch(
      `${baseUrl}/api/interviews/${configurationId}/answers`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': sessionToken,
        },
        body: JSON.stringify({
          questionId: 'tech-01',
          questionNumber: 1,
          questionPrompt: 'Explain middleware.',
          answerText: 'Middleware handles request pipeline.',
        }),
      }
    )
    assert.equal(goodRes.status, 201)

    // Wrong token on report & PDF blocked with 403
    const badReport = await fetch(
      `${baseUrl}/api/interviews/${configurationId}/report`,
      { headers: { 'x-session-token': 'tok_attacker' } }
    )
    assert.equal(badReport.status, 403)

    const badPdf = await fetch(
      `${baseUrl}/api/interviews/${configurationId}/report/pdf`,
      { headers: { 'x-session-token': 'tok_attacker' } }
    )
    assert.equal(badPdf.status, 403)
  })

  it('rejects malformed JSON (400) and oversized payloads (413) safely', async () => {
    const badJson = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"role": broken',
    })
    assert.equal(badJson.status, 400)
    assert.equal((await badJson.json()).error.code, 'INVALID_JSON')

    const tooLarge = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'Backend Developer',
        jobDescription: 'x'.repeat(120 * 1024),
      }),
    })
    assert.equal(tooLarge.status, 413)
    assert.equal((await tooLarge.json()).error.code, 'PAYLOAD_TOO_LARGE')
  })

  it('sanitizes unexpected 500 errors and strips stack traces in production mode', () => {
    const originalProd = env.isProduction
    env.isProduction = true

    try {
      let capturedStatus = null
      let capturedBody = null
      const mockRes = {
        status(code) {
          capturedStatus = code
          return this
        },
        json(payload) {
          capturedBody = payload
          return this
        },
      }

      errorHandler(
        new Error('mongodb://secret:password@internal-host:27017 failed'),
        { originalUrl: '/api/secret' },
        mockRes,
        () => {}
      )

      assert.equal(capturedStatus, 500)
      assert.equal(capturedBody.success, false)
      assert.equal(capturedBody.error.stack, undefined)
      assert.equal(capturedBody.error.path, undefined)
      assert.equal(
        capturedBody.error.message,
        'An unexpected internal error occurred.'
      )
    } finally {
      env.isProduction = originalProd
    }
  })

  it('supports pagination on interview history and voice analysis session lists', async () => {
    for (const num of [1, 2, 3]) {
      await fetch(`${baseUrl}/api/interviews/sess_pg_${num}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: 'tech-01',
          questionNumber: 1,
          questionPrompt: 'Prompt',
          answerText: `Answer ${num}`,
        }),
      })

      const vRes = await fetch(`${baseUrl}/api/voice-analysis/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'practice',
          prompt: `Practice prompt ${num}`,
          targetDurationSeconds: 60,
        }),
      })
      const { sessionId } = (await vRes.json()).data
      await fetch(`${baseUrl}/api/voice-analysis/sessions/${sessionId}/results`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: 'Sample clean voice answer.',
          totalDurationSeconds: 10,
          speakingDurationSeconds: 9,
          silenceDurationSeconds: 1,
          totalWords: 4,
          wpm: 135,
          totalFillerCount: 0,
          fillerFrequencyPer100Words: 0,
          significantPauses: 0,
          longPauses: 0,
          averagePauseDurationSeconds: 0,
        }),
      })
    }

    const intPage = await (
      await fetch(`${baseUrl}/api/interviews/sessions?page=1&limit=2`)
    ).json()
    assert.equal(intPage.data.sessions.length, 2)
    assert.equal(intPage.data.pagination.totalItems, 3)
    assert.equal(intPage.data.pagination.totalPages, 2)
    assert.equal(intPage.data.pagination.hasMore, true)

    const voicePage = await (
      await fetch(`${baseUrl}/api/voice-analysis/sessions?page=2&limit=2`)
    ).json()
    assert.equal(voicePage.data.sessions.length, 1)
    assert.equal(voicePage.data.pagination.hasMore, false)
  })

  it('defines justified Mongoose schema indexes for InterviewRecord and SystemHeartbeat', () => {
    const interviewIndexes = InterviewRecord.schema.indexes()
    const heartbeatIndexes = SystemHeartbeat.schema.indexes()
    assert.ok(interviewIndexes.length >= 2)
    assert.ok(heartbeatIndexes.length >= 1)
  })

  it('completes full end-to-end candidate workflow across resume, JD, questions, answer, follow-up, evaluation, report, PDF, and analytics', async () => {
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-ai', model: 'm-e2e', configured: true }),
      async generateCompletion({ systemPrompt }) {
        if (systemPrompt.includes('resume reviewer')) {
          return {
            provider: 'mock-ai',
            rawText: JSON.stringify({
              strengths: ['Strong MERN stack experience'],
              missingInformation: ['Quantified latency metrics'],
              suggestedImprovements: ['Add testing outcomes'],
              roleSuitabilityInsights: 'Aligned with MERN roles.',
            }),
          }
        }
        if (systemPrompt.includes('interview designer')) {
          return {
            provider: 'mock-ai',
            rawText: JSON.stringify({
              languageSupported: true,
              fallbackLanguageNotice: null,
              questions: [
                {
                  questionText: 'How did you build InterviewIQ AI with React and Express?',
                  category: 'Project-Related',
                  difficulty: 'Medium',
                  reasonForAsking: 'Grounded in your InterviewIQ AI project.',
                  relatedResumeItem: 'InterviewIQ AI',
                  evaluationCriteria: ['Clarity', 'Architecture'],
                },
              ],
            }),
          }
        }
        if (systemPrompt.includes('adaptive interviewer')) {
          return {
            provider: 'mock-ai',
            rawText: JSON.stringify({
              shouldAskFollowUp: true,
              followUpQuestion: 'How did you validate incoming Express payloads?',
              difficultyAdjustment: 'harder',
              reason: 'Probe validation layer.',
              languageSupported: true,
            }),
          }
        }
        if (systemPrompt.includes('interview evaluator')) {
          return {
            provider: 'mock-ai',
            rawText: JSON.stringify({
              scores: {
                relevance: 85,
                clarity: 82,
                depth: 78,
                structure: 80,
                technicalAccuracy: 88,
              },
              strengths: ['Clear React + Express architecture'],
              improvementAreas: ['Include rate-limiting details'],
              missingKeyPoints: ['Error handling'],
              explanation: 'Solid end-to-end overview.',
              improvedSampleAnswer: 'In InterviewIQ AI, I separated routes, controllers, and Zod validators cleanly.',
              practicalTip: 'Cite specific middleware layers.',
              starAnalysis: null,
            }),
          }
        }
        return {
          provider: 'mock-ai',
          rawText: JSON.stringify({
            recommendedTopics: ['Express middleware hardening'],
            weeklyGoals: ['Complete 2 technical drills'],
          }),
        }
      },
    })

    // 1. Analyze resume
    const fd = new FormData()
    fd.append('resume', new Blob([createSamplePdf()], { type: 'application/pdf' }), 'jordan.pdf')
    const rsm = (await (await fetch(`${baseUrl}/api/resume/analyze`, { method: 'POST', body: fd })).json()).data
    assert.ok(rsm.extractedFacts.technicalSkills.includes('React'))

    // 2. Match JD
    const jdMatch = (
      await (
        await fetch(`${baseUrl}/api/resume/match-job`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            analysisId: rsm.analysisId,
            jobDescription: 'Seeking a MERN Stack Developer skilled in React, Node.js, Express, MongoDB, and Docker.',
          }),
        })
      ).json()
    ).data
    assert.ok(jdMatch.matchedSkills.includes('React'))
    assert.ok(jdMatch.missingSkills.includes('Docker'))

    // 3. Configure interview
    const cfg = (
      await (
        await fetch(`${baseUrl}/api/interviews/configure`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: 'MERN Stack Developer',
            experience: 'Fresher',
            interviewType: 'Technical',
            difficulty: 'Medium',
            duration: 20,
            questionCount: 5,
            language: 'English',
            personality: 'Friendly Mentor',
          }),
        })
      ).json()
    ).data

    // 4. Generate personalized questions
    const qSet = (
      await (
        await fetch(`${baseUrl}/api/interviews/generate-questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: 'MERN Stack Developer',
            analysisId: rsm.analysisId,
            questionCount: 1,
            personality: 'Friendly Mentor',
          }),
        })
      ).json()
    ).data
    assert.equal(qSet.questions.length, 1)

    // 5. Submit answer
    const ans = (
      await (
        await fetch(`${baseUrl}/api/interviews/${cfg.configurationId}/answers`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session-token': cfg.sessionToken,
          },
          body: JSON.stringify({
            questionId: qSet.questions[0].id,
            questionNumber: 1,
            questionPrompt: qSet.questions[0].prompt,
            answerText: 'I used React on the frontend and Express with MongoDB on the backend.',
            inputMethod: 'voice',
            recordingDurationSeconds: 45,
            totalQuestions: 1,
          }),
        })
      ).json()
    ).data

    // 6. Adaptive follow-up (within limit when totalQuestions=2)
    const fu = (
      await (
        await fetch(`${baseUrl}/api/interviews/${cfg.configurationId}/follow-up`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionPrompt: qSet.questions[0].prompt,
            answerText: ans.answer.answerText,
            currentQuestionNumber: 1,
            totalQuestions: 2,
            remainingMinutes: 18,
          }),
        })
      ).json()
    ).data
    assert.equal(fu.shouldAskFollowUp, true)

    // 7. Evaluate answer
    const ev = (
      await (
        await fetch(
          `${baseUrl}/api/interviews/${cfg.configurationId}/answers/${ans.answer.answerId}/evaluate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-session-token': cfg.sessionToken,
            },
            body: '{}',
          }
        )
      ).json()
    ).data
    assert.equal(ev.evaluation.overallScore, 82.9)

    // 8. Final Report & PDF
    const rep = (
      await (
        await fetch(`${baseUrl}/api/interviews/${cfg.configurationId}/report`, {
          headers: { 'x-session-token': cfg.sessionToken },
        })
      ).json()
    ).data
    assert.equal(rep.overallInterviewScore, 82.9)

    const pdfRes = await fetch(
      `${baseUrl}/api/interviews/${cfg.configurationId}/report/pdf`,
      { headers: { 'x-session-token': cfg.sessionToken } }
    )
    assert.equal(pdfRes.status, 200)
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf')

    // 9. Analytics overview & history
    const ov = (await (await fetch(`${baseUrl}/api/analytics/overview`)).json()).data
    assert.equal(ov.totalInterviews, 1)
    assert.equal(ov.averageInterviewScore, 82.9)
  })

  it('allows x-session-token in browser CORS preflight and rejects disallowed origins cleanly', async () => {
    const preflight = await fetch(`${baseUrl}/api/interviews/cfg_cors_test/answers`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type, x-session-token',
      },
    })
    assert.equal(preflight.status, 204)
    const allowHeaders = (preflight.headers.get('access-control-allow-headers') || '').toLowerCase()
    assert.ok(allowHeaders.includes('x-session-token'), `Missing x-session-token in ${allowHeaders}`)

    const badOrigin = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://malicious.example.com' },
    })
    assert.equal(badOrigin.status, 403)
    const badBody = await badOrigin.json()
    assert.equal(badBody.error.code, 'CORS_ORIGIN_DENIED')
  })

  it('accepts AI-generated question categories (Resume-Based, Project-Related, Scenario-Based) on answer submission and evaluation', async () => {
    const cfgRes = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'Full Stack Developer',
        experience: 'Intermediate',
        interviewType: 'Technical',
        difficulty: 'Medium',
        duration: 20,
        questionCount: 5,
        language: 'English',
        personality: 'Professional Recruiter',
      }),
    })
    const cfg = (await cfgRes.json()).data

    const ansRes = await fetch(
      `${baseUrl}/api/interviews/${cfg.configurationId}/answers`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-token': cfg.sessionToken,
        },
        body: JSON.stringify({
          questionId: 'ai-q-resume-1',
          questionNumber: 1,
          questionPrompt: 'Walk through the architecture of your resume project.',
          category: 'Resume-Based',
          answerText: 'I designed the REST API with Express, Zod validation, and MongoDB indexes.',
          inputMethod: 'text',
        }),
      }
    )
    assert.equal(ansRes.status, 201)
    const ansBody = (await ansRes.json()).data
    assert.equal(ansBody.answer.category, 'Resume-Based')
  })
})
