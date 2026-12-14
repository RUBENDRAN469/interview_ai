import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { aiService } from '../src/services/ai/aiService.js'
import {
  analyzeTranscriptFillers,
  classifySpeakingSpeed,
  clearVoiceSessionsForTesting,
} from '../src/services/voiceAnalysis.service.js'

describe('Milestone 9 - Voice Intelligence & AI Speaking Coach', () => {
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
    clearVoiceSessionsForTesting()
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  beforeEach(() => {
    clearVoiceSessionsForTesting()
    aiService.resetProvider()
  })

  it('classifies all 5 speaking speed ranges accurately', () => {
    assert.equal(classifySpeakingSpeed(0).label, 'No Speech Measured')
    assert.equal(classifySpeakingSpeed(85).label, 'Slow')
    assert.equal(classifySpeakingSpeed(115).label, 'Moderate-slow')
    assert.equal(classifySpeakingSpeed(150).label, 'Comfortable')
    assert.equal(classifySpeakingSpeed(180).label, 'Fast')
    assert.equal(classifySpeakingSpeed(210).label, 'Very fast')
  })

  it('detects filler words and computes frequency per 100 words accurately', () => {
    const sample =
      'Um I basically built React APIs, you know, so it was actually fast and like clean.'
    const res = analyzeTranscriptFillers(sample)
    // Total words: 16
    // Fillers: um(1), basically(1), you know(1), so(1), actually(1), like(1) = 6
    assert.equal(res.totalWords, 16)
    assert.equal(res.totalFillerCount, 6)
    assert.equal(res.fillerFrequencyPer100Words, 37.5)

    const empty = analyzeTranscriptFillers('   ')
    assert.equal(empty.totalWords, 0)
    assert.equal(empty.totalFillerCount, 0)
    assert.equal(empty.fillerFrequencyPer100Words, 0)
  })

  it('rejects impossible metrics and unknown fields (including raw audio blobs)', async () => {
    const createRes = await fetch(`${baseUrl}/api/voice-analysis/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'practice',
        prompt: 'Walk me through a challenging technical bug you resolved.',
        targetDurationSeconds: 60,
        language: 'English',
      }),
    })
    assert.equal(createRes.status, 201)
    const session = (await createRes.json()).data
    assert.equal(session.rawAudioStored, false)

    // 1. Inconsistent: speakingDurationSeconds > totalDurationSeconds
    const badDur = await fetch(
      `${baseUrl}/api/voice-analysis/sessions/${session.sessionId}/results`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: 'Hello world',
          totalDurationSeconds: 10,
          speakingDurationSeconds: 25,
          silenceDurationSeconds: 2,
          totalWords: 2,
          wpm: 12,
          totalFillerCount: 0,
          fillerFrequencyPer100Words: 0,
          significantPauses: 0,
          longPauses: 0,
          averagePauseDurationSeconds: 0,
        }),
      }
    )
    assert.equal(badDur.status, 400)
    assert.equal((await badDur.json()).error.code, 'VALIDATION_ERROR')

    // 2. Rejects rawAudio field
    const rawAudioRes = await fetch(
      `${baseUrl}/api/voice-analysis/sessions/${session.sessionId}/results`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: 'Hello world',
          totalDurationSeconds: 10,
          speakingDurationSeconds: 8,
          silenceDurationSeconds: 2,
          totalWords: 2,
          wpm: 15,
          totalFillerCount: 0,
          fillerFrequencyPer100Words: 0,
          significantPauses: 0,
          longPauses: 0,
          averagePauseDurationSeconds: 0,
          rawAudio: 'data:audio/webm;base64,AAAA',
        }),
      }
    )
    assert.equal(rawAudioRes.status, 400)

    // 3. Empty transcript with wpm > 0 rejected
    const badZero = await fetch(
      `${baseUrl}/api/voice-analysis/sessions/${session.sessionId}/results`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: '',
          totalDurationSeconds: 10,
          speakingDurationSeconds: 0,
          silenceDurationSeconds: 10,
          totalWords: 0,
          wpm: 140,
          totalFillerCount: 0,
          fillerFrequencyPer100Words: 0,
          significantPauses: 2,
          longPauses: 1,
          averagePauseDurationSeconds: 2.5,
        }),
      }
    )
    assert.equal(badZero.status, 400)
  })

  it('creates session, saves valid results, generates rule-based report, and aggregates overview', async () => {
    const emptyOv = await (
      await fetch(`${baseUrl}/api/voice-analysis/overview`)
    ).json()
    assert.equal(emptyOv.data.hasData, false)

    const sRes = await fetch(`${baseUrl}/api/voice-analysis/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'practice',
        prompt: 'Explain how caching reduces database load.',
        targetDurationSeconds: 60,
      }),
    })
    const { sessionId } = (await sRes.json()).data

    const submitRes = await fetch(
      `${baseUrl}/api/voice-analysis/sessions/${sessionId}/results`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript:
            'Caching keeps frequently read data in Redis so database queries drop significantly.',
          totalDurationSeconds: 30,
          speakingDurationSeconds: 26,
          silenceDurationSeconds: 4,
          totalWords: 13,
          wpm: 145,
          wpmSamples: [140, 150],
          wpmVariation: 5,
          totalFillerCount: 1,
          fillerFrequencyPer100Words: 7.7,
          fillerBreakdown: [{ phrase: 'so', count: 1 }],
          significantPauses: 1,
          longPauses: 0,
          averagePauseDurationSeconds: 1.4,
          pauseTimeline: [
            { type: 'speaking', startSec: 0, endSec: 12, durationMs: 12000 },
            {
              type: 'silence',
              startSec: 12,
              endSec: 13.4,
              durationMs: 1400,
              isSignificantPause: true,
              isLongPause: false,
            },
            { type: 'speaking', startSec: 13.4, endSec: 30, durationMs: 16600 },
          ],
        }),
      }
    )

    assert.equal(submitRes.status, 200)
    const saved = (await submitRes.json()).data
    assert.equal(saved.status, 'completed')
    assert.equal(saved.results.rawAudioStored, false)
    assert.equal(saved.results.speedClassification.label, 'Comfortable')
    assert.equal(saved.coachReport.source, 'rule_based')
    assert.ok(saved.coachReport.strengths.length >= 1)
    assert.ok(saved.coachReport.personalizedExercise)

    // Retrieve session list & detail
    const listBody = await (
      await fetch(`${baseUrl}/api/voice-analysis/sessions`)
    ).json()
    assert.equal(listBody.data.sessions.length, 1)

    const detailRes = await fetch(
      `${baseUrl}/api/voice-analysis/sessions/${sessionId}`
    )
    assert.equal(detailRes.status, 200)

    const ovBody = await (
      await fetch(`${baseUrl}/api/voice-analysis/overview`)
    ).json()
    assert.equal(ovBody.data.hasData, true)
    assert.equal(ovBody.data.totalSessions, 1)
    assert.equal(ovBody.data.averageWpm, 145)
  })
})
