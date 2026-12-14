import assert from 'node:assert/strict'
import { after, afterEach, before, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { aiService } from '../src/services/ai/aiService.js'
import {
  computeWeightedOverallScore,
  evaluateSubmittedAnswer,
} from '../src/services/aiEvaluation.service.js'
import { ApiError } from '../src/utils/ApiError.js'

function makeValidEvaluationJson({ behavioural = false, scores } = {}) {
  return JSON.stringify({
    scores: scores || {
      relevance: 84,
      clarity: 79,
      depth: 74,
      structure: 81,
      technicalAccuracy: 88,
    },
    strengths: [
      'Directly addressed the API validation pipeline.',
      'Mentioned centralized error middleware cleanly.',
      'Structured the response logically.',
    ],
    improvementAreas: [
      'Include a concrete HTTP status code example.',
      'Explain rate-limit behavior under burst traffic.',
      'Summarize trade-offs at the end.',
    ],
    missingKeyPoints: ['Idempotency considerations', 'Schema versioning'],
    explanation:
      'Strong coverage of request validation and centralized error middleware with room for deeper production examples.',
    improvedSampleAnswer:
      'In my projects, I validate incoming payloads with Zod at the route boundary and forward errors to a single Express middleware...',
    practicalTip:
      'Anchor every architectural answer with one concrete example from a project you built.',
    starAnalysis: behavioural
      ? {
          situation: { status: 'Present', explanation: 'Clearly described the team sprint context.' },
          task: { status: 'Present', explanation: 'Explained the deadline conflict.' },
          action: { status: 'Weak', explanation: 'Could detail specific steps taken during alignment.' },
          result: { status: 'Missing', explanation: 'Did not state the final measurable outcome.' },
        }
      : null,
  })
}

describe('Milestone 6 - AI Evaluation Engine & Endpoints', () => {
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
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  afterEach(() => {
    aiService.resetProvider()
  })

  it('computes documented weighted formula rounded to 1 decimal place', () => {
    const score = computeWeightedOverallScore({
      relevance: 84, // * 0.25 = 21.0
      clarity: 79,   // * 0.20 = 15.8
      depth: 74,     // * 0.20 = 14.8
      structure: 81, // * 0.15 = 12.15
      technicalAccuracy: 88, // * 0.20 = 17.6
    })
    // 21.0 + 15.8 + 14.8 + 12.15 + 17.6 = 81.35 -> 81.4
    assert.equal(score, 81.4)
  })

  it('returns 503 AI_NOT_CONFIGURED when no API key is configured (no fake scores)', async () => {
    const interviewId = 'sess_m6_nokey'
    const ansRes = await fetch(`${baseUrl}/api/interviews/${interviewId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'tech-01',
        questionNumber: 1,
        questionPrompt: 'Explain API validation.',
        category: 'Technical',
        answerText: 'I use Zod middleware before controllers.',
        inputMethod: 'text',
      }),
    })
    const ansBody = await ansRes.json()
    const answerId = ansBody.data.answer.answerId

    const evalRes = await fetch(
      `${baseUrl}/api/interviews/${interviewId}/answers/${answerId}/evaluate`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    )
    assert.equal(evalRes.status, 503)
    const evalBody = await evalRes.json()
    assert.equal(evalBody.success, false)
    assert.equal(evalBody.error.code, 'AI_NOT_CONFIGURED')
  })

  it('evaluates technical answer, persists result, prevents duplicate AI calls, and supports retrieval', async () => {
    let providerCalls = 0
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-openai', model: 'gpt-test', configured: true }),
      async generateCompletion() {
        providerCalls += 1
        return {
          provider: 'mock-openai',
          model: 'gpt-test',
          rawText: makeValidEvaluationJson({ behavioural: false }),
        }
      },
    })

    const interviewId = 'sess_m6_valid'
    const ansRes = await fetch(`${baseUrl}/api/interviews/${interviewId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'tech-01',
        questionNumber: 1,
        questionPrompt: 'How do you handle validation in Express?',
        category: 'Technical',
        role: 'MERN Stack Developer',
        answerText: 'I validate payloads with Zod and pass errors to centralized middleware.<script>alert(1)</script>',
        inputMethod: 'text',
      }),
    })
    const { data: ansData } = await ansRes.json()
    const answerId = ansData.answer.answerId

    // First evaluation
    const evalRes = await fetch(
      `${baseUrl}/api/interviews/${interviewId}/answers/${answerId}/evaluate`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    )
    assert.equal(evalRes.status, 201)
    const evalBody = await evalRes.json()
    assert.equal(evalBody.data.cached, false)

    const evaluation = evalBody.data.evaluation
    assert.equal(evaluation.overallScore, 81.4)
    assert.equal(evaluation.performanceLabel, 'Good')
    assert.equal(evaluation.starAnalysis, null)
    assert.equal(evaluation.technicalAccuracyAdapted, false)
    assert.equal(evaluation.strengths.length, 3)
    assert.equal(evaluation.improvementAreas.length, 3)
    assert.ok(evaluation.improvedSampleAnswer.length > 10)

    // Duplicate evaluation call for unchanged answer returns cached result without calling provider again
    const dupRes = await fetch(
      `${baseUrl}/api/interviews/${interviewId}/answers/${answerId}/evaluate`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    )
    assert.equal(dupRes.status, 200)
    const dupBody = await dupRes.json()
    assert.equal(dupBody.data.cached, true)
    assert.equal(providerCalls, 1)

    // List evaluations for interview
    const listRes = await fetch(`${baseUrl}/api/interviews/${interviewId}/evaluations`)
    assert.equal(listRes.status, 200)
    const listBody = await listRes.json()
    assert.equal(listBody.data.evaluatedCount, 1)
    assert.equal(listBody.data.pendingCount, 0)
    assert.equal(listBody.data.averageScore, 81.4)

    // Retrieve specific evaluation
    const detailRes = await fetch(
      `${baseUrl}/api/interviews/${interviewId}/evaluations/${evaluation.evaluationId}`
    )
    assert.equal(detailRes.status, 200)
    const detailBody = await detailRes.json()
    assert.equal(detailBody.data.evaluationId, evaluation.evaluationId)

    // Cross-interview ownership isolation check
    const crossRes = await fetch(
      `${baseUrl}/api/interviews/another_session_id/evaluations/${evaluation.evaluationId}`
    )
    assert.equal(crossRes.status, 404)
  })

  it('includes STAR analysis and adapted accuracy note for Behavioural questions', async () => {
    const result = await evaluateSubmittedAnswer(
      {
        interviewId: 'sess_behav',
        answerId: 'ans_1',
        questionId: 'behav-02',
        questionNumber: 1,
        questionPrompt: 'Tell me about a technical disagreement.',
        answerText: 'During a sprint, we disagreed on caching. I proposed a benchmark.',
        category: 'Behavioural',
        role: 'Full Stack Developer',
      },
      {
        aiClient: {
          isConfigured: () => true,
          getStatus: () => ({ provider: 'mock', model: 'm1' }),
          async generateCompletion() {
            return {
              provider: 'mock',
              model: 'm1',
              rawText: makeValidEvaluationJson({ behavioural: true }),
            }
          },
        },
      }
    )

    assert.equal(result.technicalAccuracyAdapted, true)
    assert.equal(result.technicalAccuracyLabel, 'Reasoning & Accuracy')
    assert.ok(result.criteriaAdaptationNote)
    assert.ok(result.starAnalysis)
    assert.equal(result.starAnalysis.situation.status, 'Present')
    assert.equal(result.starAnalysis.result.status, 'Missing')
  })

  it('rejects malformed JSON and out-of-range scores (0..100)', async () => {
    await assert.rejects(
      () =>
        evaluateSubmittedAnswer(
          {
            interviewId: 's1',
            answerId: 'a1',
            questionId: 'q1',
            questionNumber: 1,
            questionPrompt: 'Explain indexes.',
            answerText: 'Indexes speed up reads.',
          },
          {
            aiClient: {
              isConfigured: () => true,
              getStatus: () => ({ provider: 'mock' }),
              async generateCompletion() {
                return { provider: 'mock', rawText: 'not valid json {' }
              },
            },
          }
        ),
      (err) => err.code === 'AI_MALFORMED_RESPONSE' && err.statusCode === 502
    )

    await assert.rejects(
      () =>
        evaluateSubmittedAnswer(
          {
            interviewId: 's1',
            answerId: 'a1',
            questionId: 'q1',
            questionNumber: 1,
            questionPrompt: 'Explain indexes.',
            answerText: 'Indexes speed up reads.',
          },
          {
            aiClient: {
              isConfigured: () => true,
              getStatus: () => ({ provider: 'mock' }),
              async generateCompletion() {
                return {
                  provider: 'mock',
                  rawText: makeValidEvaluationJson({
                    scores: {
                      relevance: 120,
                      clarity: 80,
                      depth: 70,
                      structure: 75,
                      technicalAccuracy: 80,
                    },
                  }),
                }
              },
            },
          }
        ),
      (err) => err.code === 'AI_MALFORMED_RESPONSE' && err.statusCode === 502
    )
  })

  it('propagates AI provider timeouts and provider failures accurately', async () => {
    await assert.rejects(
      () =>
        evaluateSubmittedAnswer(
          {
            interviewId: 's1',
            answerId: 'a1',
            questionId: 'q1',
            questionNumber: 1,
            questionPrompt: 'Explain React.',
            answerText: 'React builds declarative UIs.',
          },
          {
            aiClient: {
              isConfigured: () => true,
              getStatus: () => ({ provider: 'mock' }),
              async generateCompletion() {
                throw new ApiError(504, 'Provider timed out', 'AI_PROVIDER_TIMEOUT')
              },
            },
          }
        ),
      (err) => err.code === 'AI_PROVIDER_TIMEOUT' && err.statusCode === 504
    )

    await assert.rejects(
      () =>
        evaluateSubmittedAnswer(
          {
            interviewId: 's1',
            answerId: 'a1',
            questionId: 'q1',
            questionNumber: 1,
            questionPrompt: 'Explain React.',
            answerText: 'React builds declarative UIs.',
          },
          {
            aiClient: {
              isConfigured: () => true,
              getStatus: () => ({ provider: 'mock' }),
              async generateCompletion() {
                throw new ApiError(429, 'Rate limited', 'AI_PROVIDER_RATE_LIMITED')
              },
            },
          }
        ),
      (err) => err.code === 'AI_PROVIDER_RATE_LIMITED' && err.statusCode === 429
    )
  })

  it('rejects excessively long answers (> 10,000 characters) at submission boundary', async () => {
    const res = await fetch(`${baseUrl}/api/interviews/sess_long_ans/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'tech-01',
        questionNumber: 1,
        questionPrompt: 'Explain Node.js event loop.',
        answerText: 'a'.repeat(10005),
      }),
    })

    assert.equal(res.status, 400)
    const body = await res.json()
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })
})
