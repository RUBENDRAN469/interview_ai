import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import express from 'express'
import rateLimit from 'express-rate-limit'
import { createApp } from '../src/app.js'
import { InterviewRecord, VoiceSessionRecord } from '../src/models/index.js'
import { aiService } from '../src/services/ai/aiService.js'
import { AnthropicProvider } from '../src/services/ai/providers/anthropicProvider.js'
import { GeminiProvider } from '../src/services/ai/providers/geminiProvider.js'
import { OpenAIProvider } from '../src/services/ai/providers/openaiProvider.js'
import {
  acquireAnswerSubmissionLock,
  acquireEvaluationLock,
  clearSessionStoreForTesting,
} from '../src/services/interviewSession.service.js'
import { clearVoiceSessionsForTesting } from '../src/services/voiceAnalysis.service.js'

describe('Milestone 13 - Complete API Integration, Reliability & AI Connectivity', () => {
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

  it('GET /api/health/ai truthfully reports 503 AI_NOT_CONFIGURED and 200 when configured without exposing keys', async () => {
    const unconfRes = await fetch(`${baseUrl}/api/health/ai`)
    assert.equal(unconfRes.status, 503)
    const unconfBody = await unconfRes.json()
    assert.equal(unconfBody.success, false)
    assert.equal(unconfBody.error.code, 'AI_NOT_CONFIGURED')
    assert.equal(unconfBody.data.configured, false)
    assert.equal(JSON.stringify(unconfBody).includes('SECRET_KEY'), false)

    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({
        provider: 'openai',
        model: 'gpt-4o-mini',
        configured: true,
        isolated: true,
        message: 'OpenAI provider configured via server environment.',
      }),
    })

    const okRes = await fetch(`${baseUrl}/api/health/ai`)
    assert.equal(okRes.status, 200)
    const okBody = await okRes.json()
    assert.equal(okBody.success, true)
    assert.equal(okBody.data.configured, true)
    assert.equal(okBody.data.provider, 'openai')
    assert.equal(okBody.data.status, 'configured')
  })

  it('enforces concurrent duplicate submission and evaluation locks with 409 conflict', () => {
    const releaseAnswer = acquireAnswerSubmissionLock('sess_dup_1', 'q1')
    assert.throws(
      () => acquireAnswerSubmissionLock('sess_dup_1', 'q1'),
      (err) => err.statusCode === 409 && err.code === 'ANSWER_SUBMISSION_IN_PROGRESS'
    )
    releaseAnswer()

    const releaseEval = acquireEvaluationLock('sess_dup_1', 'ans_1')
    assert.throws(
      () => acquireEvaluationLock('sess_dup_1', 'ans_1'),
      (err) => err.statusCode === 409 && err.code === 'EVALUATION_IN_PROGRESS'
    )
    releaseEval()
  })

  it('defines MongoDB schemas and indexes for InterviewRecord and VoiceSessionRecord', () => {
    assert.ok(InterviewRecord.schema.path('sessionToken'))
    assert.ok(VoiceSessionRecord.schema.path('sessionId'))
    const voiceIndexes = VoiceSessionRecord.schema.indexes()
    assert.ok(voiceIndexes.some(([spec]) => spec.updatedAt === -1))
  })

  it('validates OpenAI, Gemini, and Anthropic provider formats, auth headers, 429 rate limits, and 504 timeouts without exposing API keys', async () => {
    const originalFetch = globalThis.fetch
    const dummySecret = 'sk-test-never-leak-12345'

    try {
      // 1. OpenAI happy path & Bearer header check
      let capturedAuth = null
      globalThis.fetch = async (_url, opts) => {
        capturedAuth = opts.headers.Authorization
        return new Response(
          JSON.stringify({
            model: 'gpt-4o-mini',
            choices: [{ message: { content: '{"ok":true}' } }],
          }),
          { status: 200 }
        )
      }
      const openai = new OpenAIProvider({ model: 'gpt-4o-mini', apiKey: dummySecret, timeoutMs: 5000 })
      const oaRes = await openai.generateCompletion({ systemPrompt: 'sys', userPrompt: 'usr' })
      assert.equal(capturedAuth, `Bearer ${dummySecret}`)
      assert.equal(oaRes.rawText, '{"ok":true}')

      // 2. Gemini x-goog-api-key check & 429 propagation
      let capturedGoogKey = null
      globalThis.fetch = async (_url, opts) => {
        capturedGoogKey = opts.headers['x-goog-api-key']
        return new Response('rate limit', { status: 429 })
      }
      const gemini = new GeminiProvider({ model: 'gemini-2.5-flash', apiKey: dummySecret, timeoutMs: 5000 })
      await assert.rejects(
        () => gemini.generateCompletion({ systemPrompt: 'sys', userPrompt: 'usr' }),
        (err) => {
          assert.equal(err.statusCode, 429)
          assert.equal(err.code, 'AI_PROVIDER_RATE_LIMITED')
          assert.equal(err.message.includes(dummySecret), false)
          return true
        }
      )
      assert.equal(capturedGoogKey, dummySecret)

      // 3. Anthropic 401 auth failure -> 502 AI_PROVIDER_AUTH_FAILED (no secret leak)
      globalThis.fetch = async () => new Response('unauthorized', { status: 401 })
      const anthropic = new AnthropicProvider({ model: 'claude-3-5-haiku-latest', apiKey: dummySecret, timeoutMs: 5000 })
      await assert.rejects(
        () => anthropic.generateCompletion({ systemPrompt: 'sys', userPrompt: 'usr' }),
        (err) => {
          assert.equal(err.statusCode, 502)
          assert.equal(err.code, 'AI_PROVIDER_AUTH_FAILED')
          assert.equal(err.message.includes(dummySecret), false)
          return true
        }
      )

      // 4. Timeout AbortError -> 504 AI_PROVIDER_TIMEOUT
      globalThis.fetch = async () => {
        const err = new Error('aborted')
        err.name = 'AbortError'
        throw err
      }
      await assert.rejects(
        () => openai.generateCompletion({ systemPrompt: 'sys', userPrompt: 'usr' }),
        (err) => err.statusCode === 504 && err.code === 'AI_PROVIDER_TIMEOUT'
      )
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('enforces express-rate-limit 429 responses cleanly on burst requests', async () => {
    const miniApp = express()
    miniApp.use(
      rateLimit({
        windowMs: 60000,
        limit: 2,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: {
          success: false,
          error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Rate limit exceeded' },
        },
      })
    )
    miniApp.get('/ping', (_req, res) => res.json({ ok: true }))

    const miniSrv = miniApp.listen(0)
    const { port } = miniSrv.address()
    try {
      const r1 = await fetch(`http://127.0.0.1:${port}/ping`)
      const r2 = await fetch(`http://127.0.0.1:${port}/ping`)
      const r3 = await fetch(`http://127.0.0.1:${port}/ping`)
      assert.equal(r1.status, 200)
      assert.equal(r2.status, 200)
      assert.equal(r3.status, 429)
      const body3 = await r3.json()
      assert.equal(body3.error.code, 'RATE_LIMIT_EXCEEDED')
    } finally {
      await new Promise((resolve) => miniSrv.close(resolve))
    }
  })
})
