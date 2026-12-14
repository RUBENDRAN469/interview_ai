import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { aiService } from '../src/services/ai/aiService.js'
import { clearSessionStoreForTesting } from '../src/services/interviewSession.service.js'
import { ApiError } from '../src/utils/ApiError.js'

describe('Milestone 11 - AI Interview Copilot & Learning Assistant', () => {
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
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  beforeEach(() => {
    clearSessionStoreForTesting()
    aiService.resetProvider()
  })

  it('refuses chat, concept explain, and answer-plan with 503 AI_NOT_CONFIGURED when no AI key is configured', async () => {
    const [chatRes, explainRes, planRes] = await Promise.all([
      fetch(`${baseUrl}/api/copilot/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'hint',
          message: 'Give me a hint on closures in JavaScript.',
        }),
      }),
      fetch(`${baseUrl}/api/copilot/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: 'React' }),
      }),
      fetch(`${baseUrl}/api/copilot/answer-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: 'Tell me about a time you resolved a production outage.',
          questionCategory: 'Behavioural',
        }),
      }),
    ])

    for (const res of [chatRes, explainRes, planRes]) {
      assert.equal(res.status, 503)
      const body = await res.json()
      assert.equal(body.error.code, 'AI_NOT_CONFIGURED')
    }
  })

  it('handles AI provider timeout (504) and malformed AI JSON responses (502)', async () => {
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-ai', model: 'm-timeout', configured: true }),
      async generateCompletion() {
        throw new ApiError(504, 'AI provider timed out.', 'AI_TIMEOUT')
      },
    })

    const timeoutRes = await fetch(`${baseUrl}/api/copilot/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'explain_question',
        message: 'Explain this system design prompt.',
      }),
    })
    assert.equal(timeoutRes.status, 504)
    const timeoutBody = await timeoutRes.json()
    assert.equal(timeoutBody.error.code, 'AI_TIMEOUT')

    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-ai', model: 'm-bad', configured: true }),
      async generateCompletion() {
        return { provider: 'mock-ai', rawText: 'not-valid-json' }
      },
    })

    const malformedRes = await fetch(`${baseUrl}/api/copilot/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'MongoDB' }),
    })
    assert.equal(malformedRes.status, 502)
    const malformedBody = await malformedRes.json()
    assert.equal(malformedBody.error.code, 'AI_MALFORMED_RESPONSE')
  })

  it('returns sanitized copilot chat and technical concept explanation when configured', async () => {
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-ai', model: 'm-copilot', configured: true }),
      async generateCompletion({ systemPrompt }) {
        if (systemPrompt.includes('Practice Copilot')) {
          return {
            provider: 'mock-ai',
            rawText: JSON.stringify({
              replyMarkdown:
                '## Thinking Cue\nFocus on **lexical scope**.<script>alert(1)</script>',
              keyTopics: ['Lexical scope', 'Garbage collection'],
              hintsWithoutSpoilers: ['Ask how inner functions retain outer references.'],
              followUpPrompts: ['How do closures cause memory leaks?'],
            }),
          }
        }
        return {
          provider: 'mock-ai',
          rawText: JSON.stringify({
            topic: 'Node.js',
            simpleExplanation:
              'Node.js runs JavaScript outside the browser using an event-driven I/O loop.',
            detailedExplanation:
              'Powered by V8 and libuv, Node.js delegates blocking I/O to OS threads while running callbacks on the event loop.',
            realWorldExample:
              'Handling thousands of concurrent REST API connections in Express.',
            commonInterviewQuestions: ['How does the Node.js event loop work?'],
            importantConcepts: ['libuv', 'Non-blocking I/O', 'Microtask queue'],
            commonMistakes: ['Assuming CPU-heavy loops run on worker threads automatically.'],
            followUpPracticeQuestions: ['Compare process.nextTick vs setImmediate.'],
          }),
        }
      },
    })

    const chatRes = await fetch(`${baseUrl}/api/copilot/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'hint',
        message: 'Hint me on JavaScript closures without giving the full answer.',
        questionContext: {
          questionPrompt: 'Explain closures in JavaScript.',
          category: 'Technical',
        },
      }),
    })
    assert.equal(chatRes.status, 200)
    const chatBody = (await chatRes.json()).data
    assert.equal(chatBody.mode, 'hint')
    assert.equal(chatBody.replyMarkdown.includes('<script>'), false)
    assert.ok(chatBody.hintsWithoutSpoilers.length > 0)

    const explainRes = await fetch(`${baseUrl}/api/copilot/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'Node.js', level: 'Intermediate' }),
    })
    assert.equal(explainRes.status, 200)
    const explainBody = (await explainRes.json()).data
    assert.equal(explainBody.topic, 'Node.js')
    assert.ok(explainBody.importantConcepts.includes('libuv'))
    assert.ok(explainBody.commonMistakes.length > 0)
  })

  it('generates structured STAR, Technical, Coding, and System Design answer plans', async () => {
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-ai', model: 'm-plan', configured: true }),
      async generateCompletion({ userPrompt }) {
        const parsedPrompt = JSON.parse(userPrompt)
        const map = {
          star: ['situation', 'task', 'action', 'result'],
          technical: ['definition', 'explanation', 'example', 'conclusion'],
          coding: ['problem', 'approach', 'implementation', 'complexity'],
          system_design: ['requirements', 'architecture', 'tradeOffs', 'scalability'],
        }
        const keys = map[parsedPrompt.frameworkId]
        return {
          provider: 'mock-ai',
          rawText: JSON.stringify({
            sections: keys.map((key) => ({
              key,
              title: key,
              guidance: `Organize your ${key} points concisely.`,
              keyPointsToInclude: [`${key} detail 1`, `${key} detail 2`],
              draftingPrompt: `Write your genuine ${key} notes here.`,
            })),
            pitfallsToAvoid: ['Rushing past trade-offs'],
          }),
        }
      },
    })

    const cases = [
      { questionCategory: 'Behavioural', expectedFramework: 'star', expectedFirstKey: 'situation' },
      { questionCategory: 'Technical', expectedFramework: 'technical', expectedFirstKey: 'definition' },
      { questionCategory: 'Coding', expectedFramework: 'coding', expectedFirstKey: 'problem' },
      { questionCategory: 'System Design', expectedFramework: 'system_design', expectedFirstKey: 'requirements' },
    ]

    for (const c of cases) {
      const res = await fetch(`${baseUrl}/api/copilot/answer-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionPrompt: `Sample ${c.questionCategory} interview prompt.`,
          questionCategory: c.questionCategory,
        }),
      })
      assert.equal(res.status, 200)
      const plan = (await res.json()).data
      assert.equal(plan.framework, c.expectedFramework)
      assert.equal(plan.sections.length, 4)
      assert.equal(plan.sections[0].key, c.expectedFirstKey)
    }
  })

  it('returns honest empty recommendations when no evaluations exist, then real score-backed recommendations', async () => {
    const emptyRes = await fetch(`${baseUrl}/api/copilot/recommendations`)
    assert.equal(emptyRes.status, 200)
    const emptyData = (await emptyRes.json()).data
    assert.equal(emptyData.hasEvaluationData, false)
    assert.equal(emptyData.verifiedPerformance.evaluatedCount, 0)
    assert.equal(emptyData.learningPlan.recommendedTopics.length, 0)

    // Submit and evaluate one real answer with mock AI
    aiService.setProviderForTesting({
      isConfigured: () => true,
      getStatus: () => ({ provider: 'mock-ai', model: 'm-rec', configured: true }),
      async generateCompletion({ systemPrompt }) {
        if (systemPrompt.includes('interview evaluator')) {
          return {
            provider: 'mock-ai',
            rawText: JSON.stringify({
              scores: {
                relevance: 84,
                clarity: 80,
                depth: 58,
                structure: 76,
                technicalAccuracy: 82,
              },
              strengths: ['Clear opening'],
              improvementAreas: ['Add deeper production trade-offs'],
              missingKeyPoints: ['Failure modes'],
              explanation: 'Needs more depth and concrete failure analysis.',
              improvedSampleAnswer: 'Discuss failover and retry budgets.',
              practicalTip: 'Include concrete failure modes.',
              starAnalysis: null,
            }),
          }
        }
        return {
          provider: 'mock-ai',
          rawText: JSON.stringify({
            recommendedTopics: ['Deep Dive into Distributed Caching Trade-offs'],
            dailyPracticeTasks: [
              { id: 'act_depth', title: 'Add 2 concrete failure scenarios to 1 answer', estimatedMinutes: 15 },
            ],
            weeklyLearningGoals: ['Raise Depth score above 75% across 3 drills'],
            recommendedQuestionCategories: ['System Design', 'Technical'],
            revisionSuggestions: ['Review Depth rubric criteria before practicing.'],
          }),
        }
      },
    })

    const ansRes = await fetch(`${baseUrl}/api/interviews/sess_rec_m11/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'q_rec_1',
        questionNumber: 1,
        questionPrompt: 'How do you handle cache invalidation?',
        category: 'System Design',
        answerText: 'Cache invalidation uses TTLs and write-through updates to avoid stale reads.',
        inputMethod: 'text',
      }),
    })
    const { answer } = (await ansRes.json()).data

    await fetch(
      `${baseUrl}/api/interviews/sess_rec_m11/answers/${answer.answerId}/evaluate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      }
    )

    // With AI configured
    const aiRecRes = await fetch(`${baseUrl}/api/copilot/recommendations`)
    assert.equal(aiRecRes.status, 200)
    const aiRec = (await aiRecRes.json()).data
    assert.equal(aiRec.hasEvaluationData, true)
    assert.equal(aiRec.verifiedPerformance.evaluatedCount, 1)
    assert.equal(aiRec.verifiedPerformance.weakestCategory.criterion, 'depth')
    assert.equal(aiRec.recommendationSource, 'ai-assisted')

    // With AI unconfigured: still preserves real verifiedPerformance + rule-based fallback
    aiService.resetProvider()
    const ruleRecRes = await fetch(`${baseUrl}/api/copilot/recommendations`)
    assert.equal(ruleRecRes.status, 200)
    const ruleRec = (await ruleRecRes.json()).data
    assert.equal(ruleRec.hasEvaluationData, true)
    assert.equal(ruleRec.recommendationSource, 'rule-based')
    assert.equal(ruleRec.aiGenerated, false)
  })
})
