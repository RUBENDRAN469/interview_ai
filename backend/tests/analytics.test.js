import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { aiService } from '../src/services/ai/aiService.js'
import { clearSessionStoreForTesting } from '../src/services/interviewSession.service.js'

function mockProviderWithScores(scores) {
  aiService.setProviderForTesting({
    isConfigured: () => true,
    getStatus: () => ({ provider: 'mock-ai', model: 'm-test', configured: true }),
    async generateCompletion() {
      return {
        provider: 'mock-ai',
        model: 'm-test',
        rawText: JSON.stringify({
          scores,
          strengths: ['Clear structure', 'Relevant example', 'Solid terminology'],
          improvementAreas: ['Add latency numbers', 'Mention edge cases'],
          missingKeyPoints: ['Rate limit fallback'],
          explanation: 'Good coverage with minor depth gaps.',
          improvedSampleAnswer: 'Example answer structured with concrete metrics.',
          practicalTip: 'Quantify your system impact.',
          starAnalysis: null,
        }),
      }
    },
  })
}

describe('Milestone 7 - Final Reports, Analytics & PDF Export', () => {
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

  it('returns honest empty analytics when no interviews or evaluations exist', async () => {
    const ovRes = await fetch(`${baseUrl}/api/analytics/overview`)
    assert.equal(ovRes.status, 200)
    const ov = (await ovRes.json()).data
    assert.equal(ov.hasData, false)
    assert.equal(ov.totalInterviews, 0)
    assert.equal(ov.averageInterviewScore, null)
    assert.equal(ov.improvementTrend, null)

    const perfRes = await fetch(`${baseUrl}/api/analytics/performance`)
    assert.equal(perfRes.status, 200)
    const perf = (await perfRes.json()).data
    assert.equal(perf.hasData, false)
    assert.equal(perf.strongestCategory, null)

    const planRes = await fetch(`${baseUrl}/api/analytics/improvement-plan`)
    assert.equal(planRes.status, 200)
    const plan = (await planRes.json()).data
    assert.equal(plan.hasData, false)
    assert.equal(plan.practiceActivities.length, 0)
  })

  it('marks final report as incomplete when submitted answers have no evaluations', async () => {
    const cfgRes = await fetch(`${baseUrl}/api/interviews/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'React Developer',
        experience: 'Junior',
        interviewType: 'Technical',
        difficulty: 'Medium',
        duration: 20,
        questionCount: 5,
        language: 'English',
        personality: 'Professional',
      }),
    })
    const { configurationId } = (await cfgRes.json()).data

    await fetch(`${baseUrl}/api/interviews/${configurationId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'tech-01',
        questionNumber: 1,
        questionPrompt: 'Explain React reconciliation.',
        answerText: 'React diffs the virtual DOM tree efficiently.',
        totalQuestions: 5,
      }),
    })

    const repRes = await fetch(
      `${baseUrl}/api/interviews/${configurationId}/report`
    )
    assert.equal(repRes.status, 200)
    const report = (await repRes.json()).data

    assert.equal(report.isIncompleteReport, true)
    assert.equal(report.completionStatus, 'incomplete')
    assert.equal(report.overallInterviewScore, null)
    assert.equal(report.totalQuestions, 5)
    assert.equal(report.questionsAnswered, 1)
    assert.equal(report.questionsSkipped, 4)
  })

  it('computes final report, category averages, progression, filters, improvement plan, and valid PDF', async () => {
    // Session 1: Technical Medium (lower score)
    const cfg1 = await (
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
          personality: 'Professional',
        }),
      })
    ).json()
    const id1 = cfg1.data.configurationId

    const ans1 = await (
      await fetch(`${baseUrl}/api/interviews/${id1}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: 'tech-01',
          questionNumber: 1,
          questionPrompt: 'How do you handle Express errors?',
          category: 'Technical',
          answerText: 'Centralized error middleware handles thrown errors.',
          recordingDurationSeconds: 90,
          totalQuestions: 5,
        }),
      })
    ).json()

    mockProviderWithScores({
      relevance: 70,
      clarity: 68,
      depth: 52,
      structure: 65,
      technicalAccuracy: 74,
    })
    // 70*0.25 + 68*0.20 + 52*0.20 + 65*0.15 + 74*0.20 = 17.5 + 13.6 + 10.4 + 9.75 + 14.8 = 66.05 -> 66.1
    await fetch(
      `${baseUrl}/api/interviews/${id1}/answers/${ans1.data.answer.answerId}/evaluate`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    )

    // Session 2: Coding Hard (higher score)
    const cfg2 = await (
      await fetch(`${baseUrl}/api/interviews/configure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'Backend Developer',
          experience: 'Intermediate',
          interviewType: 'Coding',
          difficulty: 'Hard',
          duration: 30,
          questionCount: 5,
          language: 'English',
          personality: 'Strict',
        }),
      })
    ).json()
    const id2 = cfg2.data.configurationId

    const ans2 = await (
      await fetch(`${baseUrl}/api/interviews/${id2}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: 'code-03',
          questionNumber: 1,
          questionPrompt: 'Implement an LRU Cache.',
          category: 'Coding',
          answerText: 'Combine a Map/HashMap with a doubly linked list for O(1) operations.',
          recordingDurationSeconds: 150,
          totalQuestions: 5,
        }),
      })
    ).json()

    mockProviderWithScores({
      relevance: 90,
      clarity: 88,
      depth: 80,
      structure: 84,
      technicalAccuracy: 92,
    })
    // 90*0.25 + 88*0.2 + 80*0.2 + 84*0.15 + 92*0.2 = 22.5 + 17.6 + 16 + 12.6 + 18.4 = 87.1
    await fetch(
      `${baseUrl}/api/interviews/${id2}/answers/${ans2.data.answer.answerId}/evaluate`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    )

    // Reset AI provider to unconfigured so improvement plan uses rule-based derivation cleanly
    aiService.resetProvider()

    // Overview check across both sessions
    const ov = (await (await fetch(`${baseUrl}/api/analytics/overview`)).json()).data
    assert.equal(ov.totalInterviews, 2)
    assert.equal(ov.evaluatedInterviews, 2)
    assert.equal(ov.averageInterviewScore, 76.6) // (66.1 + 87.1) / 2 = 76.6
    assert.equal(ov.bestInterviewScore, 87.1)
    assert.equal(ov.totalPracticeMinutes, 4) // (90 + 150) / 60 = 4
    assert.equal(ov.improvementTrend.formatted, '+21')

    // Category + difficulty filter check
    const filteredOv = (
      await (
        await fetch(
          `${baseUrl}/api/analytics/overview?range=7d&category=Coding&difficulty=Hard`
        )
      ).json()
    ).data
    assert.equal(filteredOv.totalInterviews, 1)
    assert.equal(filteredOv.averageInterviewScore, 87.1)

    // Invalid filter rejected
    const badFilter = await fetch(`${baseUrl}/api/analytics/overview?range=999d`)
    assert.equal(badFilter.status, 400)

    // Performance breakdown check
    const perf = (await (await fetch(`${baseUrl}/api/analytics/performance`)).json()).data
    assert.equal(perf.hasData, true)
    assert.equal(perf.strongestCategory.label, 'Technical Accuracy')
    assert.equal(perf.weakestCategory.label, 'Depth')
    assert.equal(perf.progressionSeries.length, 2)
    assert.equal(perf.interviewCategoryBreakdown.length, 2)

    // Rule-based personalized improvement plan + activity completion toggle
    const plan = (
      await (await fetch(`${baseUrl}/api/analytics/improvement-plan`)).json()
    ).data
    assert.equal(plan.hasData, true)
    assert.equal(plan.source, 'rule_based')
    assert.equal(plan.topPriorities[0].criterion, 'Depth')
    assert.equal(plan.progressSummary.completedActivities, 0)

    const actId = plan.practiceActivities[0].id
    const toggleRes = await fetch(
      `${baseUrl}/api/analytics/improvement-plan/activities/${actId}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: true }),
      }
    )
    assert.equal(toggleRes.status, 200)
    const toggleData = (await toggleRes.json()).data
    assert.equal(toggleData.plan.progressSummary.completedActivities, 1)

    // Final report check
    const rep = (
      await (await fetch(`${baseUrl}/api/interviews/${id2}/report`)).json()
    ).data
    assert.equal(rep.overallInterviewScore, 87.1)
    assert.equal(rep.strongestCategory.label, 'Technical Accuracy')
    assert.equal(rep.weakestCategory.label, 'Depth')
    assert.equal(rep.shareableLinkEnabled, false)

    // PDF download check
    const pdfRes = await fetch(`${baseUrl}/api/interviews/${id2}/report/pdf`)
    assert.equal(pdfRes.status, 200)
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf')
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer())
    const pdfAscii = pdfBytes.toString('ascii')
    assert.ok(pdfAscii.startsWith('%PDF-1.4'))
    assert.ok(pdfAscii.includes('InterviewIQ AI - Final Interview Report'))
    assert.ok(pdfAscii.includes('87.1 / 100'))
    assert.ok(pdfAscii.trimEnd().endsWith('%%EOF'))
  })

  it('returns 404 when requesting report or PDF for nonexistent interview', async () => {
    const rep = await fetch(`${baseUrl}/api/interviews/missing_sess_99/report`)
    assert.equal(rep.status, 404)

    const pdf = await fetch(`${baseUrl}/api/interviews/missing_sess_99/report/pdf`)
    assert.equal(pdf.status, 404)
  })
})
