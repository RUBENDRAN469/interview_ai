import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { aiService } from '../src/services/ai/aiService.js'

describe('InterviewIQ AI Backend - Milestone 1 API', () => {
  let server
  let baseUrl

  before(async () => {
    const app = createApp()
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address()
        baseUrl = `http://127.0.0.1:${address.port}`
        resolve()
      })
    })
  })

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('GET /api returns API metadata, security posture, and isolated AI status', async () => {
    const res = await fetch(`${baseUrl}/api`)
    assert.equal(res.status, 200)
    assert.ok(res.headers.get('x-content-type-options'), 'Helmet header missing')
    assert.ok(res.headers.get('ratelimit') || res.headers.get('ratelimit-policy'), 'RateLimit header missing')

    const body = await res.json()
    assert.equal(body.success, true)
    assert.equal(body.data.name, 'InterviewIQ AI API')
    assert.equal(body.data.ai.isolated, true)
    assert.equal(body.data.ai.configured, false)
  })

  it('GET /api/health returns healthy service status', async () => {
    const res = await fetch(`${baseUrl}/api/health`)
    assert.equal(res.status, 200)

    const body = await res.json()
    assert.equal(body.success, true)
    assert.equal(body.data.status, 'healthy')
    assert.equal(typeof body.data.uptimeSeconds, 'number')
  })

  it('GET /api/health?verbose=true includes system metrics', async () => {
    const res = await fetch(`${baseUrl}/api/health?verbose=true`)
    assert.equal(res.status, 200)

    const body = await res.json()
    assert.equal(body.success, true)
    assert.ok(body.data.system)
    assert.ok(body.data.system.memoryMb)
  })

  it('GET /api/health?verbose=invalid returns 400 validation error', async () => {
    const res = await fetch(`${baseUrl}/api/health?verbose=invalid`)
    assert.equal(res.status, 400)

    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })

  it('GET /api/health/database truthfully reports disconnected state when MongoDB is not connected', async () => {
    const res = await fetch(`${baseUrl}/api/health/database`)
    assert.equal(res.status, 503)

    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.data.connected, false)
    assert.equal(body.data.state, 'disconnected')
  })

  it('Unknown routes return 404 via centralized error handler', async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`)
    assert.equal(res.status, 404)

    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'ROUTE_NOT_FOUND')
  })

  it('Isolated AI service refuses execution when unconfigured', async () => {
    await assert.rejects(
      () => aiService.generateCompletion({ prompt: 'test' }),
      (err) => err.code === 'AI_NOT_CONFIGURED' && err.statusCode === 503
    )
  })

  it('POST /api/interviews/configure validates and normalizes a valid configuration', async () => {
    const payload = {
      role: 'MERN Stack Developer',
      experience: 'Fresher',
      interviewType: 'Technical',
      difficulty: 'Medium',
      duration: 20,
      questionCount: 10,
      language: 'English',
      personality: 'Professional',
      jobDescription: 'Build full-stack React and Express services.',
      resume: {
        fileName: 'candidate_resume.pdf',
        fileSizeBytes: 245760,
        mimeType: 'application/pdf',
      },
    }

    const res = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    assert.equal(res.status, 201)
    const body = await res.json()
    assert.equal(body.success, true)
    assert.ok(body.data.configurationId.startsWith('cfg_'))
    assert.equal(body.data.questionsGenerated, false)
    assert.equal(body.data.configuration.role, 'MERN Stack Developer')
    assert.equal(body.data.configuration.resumeAttached, true)
    assert.equal(body.data.estimatedMinutesPerQuestion, 2)
  })

  it('POST /api/interviews/configure rejects literal Custom Role or empty role', async () => {
    const res = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'Custom Role',
        experience: 'Junior',
        interviewType: 'Coding',
        difficulty: 'Easy',
        duration: 10,
        questionCount: 5,
        language: 'English',
        personality: 'Friendly',
      }),
    })

    assert.equal(res.status, 400)
    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })

  it('POST /api/interviews/configure rejects invalid duration, language, and oversized resume', async () => {
    const res = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'Backend Developer',
        experience: 'Senior',
        interviewType: 'System Design',
        difficulty: 'Expert',
        duration: 99,
        questionCount: 10,
        language: 'French',
        personality: 'Strict',
        resume: {
          fileName: 'resume.txt',
          fileSizeBytes: 6 * 1024 * 1024,
        },
      }),
    })

    assert.equal(res.status, 400)
    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'VALIDATION_ERROR')
    assert.ok(Array.isArray(body.error.details))
    assert.ok(body.error.details.length >= 3)
  })

  it('GET /api/questions loads structured demo questions without claiming AI generation', async () => {
    const res = await fetch(
      `${baseUrl}/api/questions?category=Technical&role=MERN%20Stack%20Developer&count=5`
    )
    assert.equal(res.status, 200)

    const body = await res.json()
    assert.equal(body.success, true)
    assert.equal(body.data.isDemoContent, true)
    assert.equal(body.data.aiGenerated, false)
    assert.equal(body.data.questions.length, 5)
    assert.ok(body.data.questions[0].prompt.includes('MERN Stack Developer'))
  })

  it('GET /api/questions rejects invalid category query', async () => {
    const res = await fetch(`${baseUrl}/api/questions?category=InvalidCat`)
    assert.equal(res.status, 400)

    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })

  it('POST /api/interviews/:interviewId/answers rejects empty answers', async () => {
    const res = await fetch(
      `${baseUrl}/api/interviews/sess_test_1234/answers`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: 'tech-01',
          questionNumber: 1,
          questionPrompt: 'Walk me through your API structure.',
          answerText: '   ',
          inputMethod: 'text',
        }),
      }
    )

    assert.equal(res.status, 400)
    const body = await res.json()
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })

  it('POST answers and GET progress track completion and preserve answers', async () => {
    const interviewId = 'sess_progress_9876'

    const postRes = await fetch(
      `${baseUrl}/api/interviews/${interviewId}/answers`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: 'tech-01',
          questionNumber: 1,
          questionPrompt: 'Walk me through your API structure.',
          answerText: 'I validate requests with Zod and delegate to services.',
          inputMethod: 'mixed',
          recordingDurationSeconds: 18,
          totalQuestions: 5,
        }),
      }
    )

    assert.equal(postRes.status, 201)
    const postBody = await postRes.json()
    assert.equal(postBody.success, true)
    assert.equal(postBody.data.answer.audioStored, false)
    assert.equal(postBody.data.answer.aiScored, false)
    assert.equal(postBody.data.answer.wordCount, 9)
    assert.equal(postBody.data.progress.completedCount, 1)
    assert.equal(postBody.data.progress.remainingCount, 4)

    const progRes = await fetch(
      `${baseUrl}/api/interviews/${interviewId}/progress?totalQuestions=5`
    )
    assert.equal(progRes.status, 200)
    const progBody = await progRes.json()
    assert.equal(progBody.success, true)
    assert.equal(progBody.data.temporarySession, true)
    assert.equal(progBody.data.authenticated, false)
    assert.equal(progBody.data.completedCount, 1)
    assert.equal(progBody.data.answers.length, 1)
    assert.equal(
      progBody.data.answers[0].answerText,
      'I validate requests with Zod and delegate to services.'
    )
  })
})
