import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { z } from 'zod'
import { VoiceSessionRecord } from '../models/VoiceSessionRecord.js'
import { ApiError } from '../utils/ApiError.js'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'

export const DEFAULT_PAUSE_THRESHOLDS = {
  silenceVolumeThreshold: 0.06,
  significantPauseMinMs: 1200,
  longPauseMinMs: 2500,
}

export const FILLER_PHRASES = [
  'you know',
  'i mean',
  'um',
  'uh',
  'like',
  'actually',
  'basically',
  'so',
]

const voiceSessionStore = new Map()

function syncVoiceSessionToDatabase(session) {
  if (mongoose.connection.readyState !== 1) return Promise.resolve(false)
  return VoiceSessionRecord.findOneAndUpdate(
    { sessionId: session.sessionId },
    {
      $set: {
        sessionId: session.sessionId,
        mode: session.mode,
        prompt: session.prompt,
        targetDurationSeconds: session.targetDurationSeconds,
        interviewId: session.interviewId || null,
        language: session.language,
        thresholds: session.thresholds,
        status: session.status,
        results: session.results
          ? { ...session.results, coachReport: session.coachReport || null }
          : null,
      },
    },
    { upsert: true, new: true }
  )
    .then(() => true)
    .catch((err) => {
      console.error(
        `[Database] Failed to sync voice session '${session.sessionId}': ${err.message}`
      )
      return false
    })
}

export async function hydrateVoiceSessionsFromDatabase() {
  if (mongoose.connection.readyState !== 1) return 0
  try {
    const records = await VoiceSessionRecord.find({}).lean()
    let loaded = 0
    for (const doc of records) {
      if (!doc?.sessionId || voiceSessionStore.has(doc.sessionId)) continue
      const coachReport = doc.results?.coachReport || null
      voiceSessionStore.set(doc.sessionId, {
        sessionId: doc.sessionId,
        mode: doc.mode || 'practice',
        prompt: doc.prompt,
        targetDurationSeconds: doc.targetDurationSeconds || 60,
        interviewId: doc.interviewId || null,
        language: doc.language || 'English',
        thresholds: doc.thresholds || DEFAULT_PAUSE_THRESHOLDS,
        rawAudioStored: false,
        status: doc.status || 'active',
        results: doc.results || null,
        coachReport,
        createdAt: doc.createdAt
          ? new Date(doc.createdAt).toISOString()
          : new Date().toISOString(),
        updatedAt: doc.updatedAt
          ? new Date(doc.updatedAt).toISOString()
          : new Date().toISOString(),
      })
      loaded += 1
    }
    return loaded
  } catch (err) {
    console.error(`[Database] Failed to hydrate voice sessions: ${err.message}`)
    return 0
  }
}

function round1(n) {
  return Math.round(n * 10) / 10
}

export function classifySpeakingSpeed(wpm) {
  if (wpm <= 0) {
    return {
      label: 'No Speech Measured',
      band: 'none',
      guideline: 'Speak for a few seconds to measure words per minute.',
    }
  }
  if (wpm < 100) {
    return {
      label: 'Slow',
      band: 'below_100',
      guideline: 'Below 100 WPM (indicative slow pacing). Try grouping phrases into smoother clauses.',
    }
  }
  if (wpm < 130) {
    return {
      label: 'Moderate-slow',
      band: '100_130',
      guideline: '100-130 WPM (deliberate, steady pacing).',
    }
  }
  if (wpm <= 170) {
    return {
      label: 'Comfortable',
      band: '130_170',
      guideline: '130-170 WPM (comfortable conversational guideline range).',
    }
  }
  if (wpm <= 190) {
    return {
      label: 'Fast',
      band: '170_190',
      guideline: '170-190 WPM (fast pacing — brief pauses between points can aid clarity).',
    }
  }
  return {
    label: 'Very fast',
    band: 'above_190',
    guideline: 'Above 190 WPM (very fast — slow slightly on key technical terms).',
  }
}

export function analyzeTranscriptFillers(transcript) {
  const clean = String(transcript || '').trim()
  if (!clean) {
    return {
      totalWords: 0,
      totalFillerCount: 0,
      fillerFrequencyPer100Words: 0,
      fillerBreakdown: FILLER_PHRASES.map((phrase) => ({ phrase, count: 0 })),
    }
  }

  const totalWords = clean.split(/\s+/).length
  let working = clean.toLowerCase()
  const counts = new Map(FILLER_PHRASES.map((p) => [p, 0]))

  // Match multi-word filler phrases first to avoid double counting
  for (const phrase of ['you know', 'i mean']) {
    const regex = new RegExp(`\\b${phrase}\\b`, 'gi')
    const matches = working.match(regex)
    if (matches) {
      counts.set(phrase, matches.length)
      working = working.replace(regex, ' ')
    }
  }

  for (const word of ['um', 'uh', 'like', 'actually', 'basically', 'so']) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi')
    const matches = working.match(regex)
    if (matches) {
      counts.set(word, matches.length)
    }
  }

  const fillerBreakdown = FILLER_PHRASES.map((phrase) => ({
    phrase,
    count: counts.get(phrase) || 0,
  }))

  const totalFillerCount = fillerBreakdown.reduce((s, i) => s + i.count, 0)
  const fillerFrequencyPer100Words =
    totalWords > 0
      ? Math.min(100, round1((totalFillerCount / totalWords) * 100))
      : 0

  return {
    totalWords,
    totalFillerCount,
    fillerFrequencyPer100Words,
    fillerBreakdown,
  }
}

export function createVoiceAnalysisSession({
  mode = 'practice',
  prompt,
  targetDurationSeconds = 60,
  interviewId = null,
  language = 'English',
  thresholds = DEFAULT_PAUSE_THRESHOLDS,
}) {
  const sessionId = `va_${crypto.randomUUID()}`
  const now = new Date().toISOString()

  const session = {
    sessionId,
    mode,
    prompt,
    targetDurationSeconds,
    interviewId: interviewId || null,
    language,
    thresholds: { ...DEFAULT_PAUSE_THRESHOLDS, ...thresholds },
    rawAudioStored: false,
    status: 'active',
    results: null,
    coachReport: null,
    createdAt: now,
    updatedAt: now,
  }

  voiceSessionStore.set(sessionId, session)
  void syncVoiceSessionToDatabase(session)
  return session
}

const aiCoachReportSchema = z.object({
  strengths: z.array(z.string().trim().min(5)).max(3),
  improvementSuggestions: z.array(z.string().trim().min(5)).max(3),
  claritySuggestions: z.array(z.string().trim().min(5)).max(3),
  personalizedExercise: z.string().trim().min(10).max(600),
  shortPracticePlan: z.array(z.string().trim().min(5)).min(1).max(4),
})

function buildRuleBasedCoachReport(metrics, speedClassification) {
  if (metrics.totalWords === 0) {
    return {
      source: 'rule_based',
      aiGenerated: false,
      label: 'Rule-Based Coaching Summary (No Speech Captured)',
      hasSpeechData: false,
      strengths: [],
      improvementSuggestions: [
        'No recognized words were recorded. Speak closer to the microphone or edit/enter transcript text to analyze pacing and fillers.',
      ],
      claritySuggestions: [
        'Verify microphone permissions and test audio bars before starting a speaking drill.',
      ],
      personalizedExercise:
        'Run a 1-minute warm-up prompt describing your favorite technical project out loud.',
      shortPracticePlan: [
        'Check browser microphone permissions and Web Speech API availability.',
        'Complete one 1-minute speaking challenge to establish a real WPM baseline.',
      ],
    }
  }

  const strengths = []
  const improvementSuggestions = []
  const claritySuggestions = []

  if (metrics.wpm >= 130 && metrics.wpm <= 170) {
    strengths.push(
      `Maintained a comfortable speaking pace (${metrics.wpm} WPM within the 130-170 WPM guideline).`
    )
  } else if (metrics.wpm < 130) {
    improvementSuggestions.push(
      `Speaking speed averaged ${metrics.wpm} WPM (${speedClassification.label}). Practice linking ideas smoothly toward 130-170 WPM.`
    )
  } else {
    improvementSuggestions.push(
      `Speaking speed averaged ${metrics.wpm} WPM (${speedClassification.label}). Insert brief 0.5-1s pauses after key technical points.`
    )
  }

  if (metrics.fillerFrequencyPer100Words <= 3) {
    strengths.push(
      `Low filler word frequency (${metrics.fillerFrequencyPer100Words} per 100 words across ${metrics.totalWords} recognized words).`
    )
  } else {
    const topFiller = [...(metrics.fillerBreakdown || [])]
      .sort((a, b) => b.count - a.count)
      .find((f) => f.count > 0)
    improvementSuggestions.push(
      `Detected ${metrics.totalFillerCount} filler words (${metrics.fillerFrequencyPer100Words}/100 words${topFiller ? `, led by "${topFiller.phrase}"` : ''}). Replace fillers with silent breaths.`
    )
  }

  if (metrics.longPauses === 0 && metrics.significantPauses <= 3) {
    strengths.push(
      'Steady verbal flow with well-controlled pauses between thoughts.'
    )
  } else if (metrics.longPauses > 0) {
    improvementSuggestions.push(
      `Recorded ${metrics.longPauses} long pause${metrics.longPauses === 1 ? '' : 's'} (>= 2.5s). Use a brief signpost phrase ("First, ... Next, ...") while organizing thoughts.`
    )
  }

  if (metrics.wpmVariation <= 25 && metrics.wpmSamples?.length >= 2) {
    strengths.push('Consistent pacing stability across the response.')
  }

  claritySuggestions.push(
    'Lead each answer with a 1-sentence summary before diving into implementation details.'
  )
  claritySuggestions.push(
    'Natural pauses under 1.2s help listeners absorb technical concepts—do not rush to eliminate every pause.'
  )

  const personalizedExercise =
    metrics.fillerFrequencyPer100Words > 3
      ? '60-Second Zero-Filler Drill: Answer the same prompt while pausing silently for 1 beat whenever you feel an "um", "uh", or "like" coming.'
      : metrics.wpm > 170
        ? 'Metronome Pacing Drill: Re-record a 1-minute summary deliberately pausing 1 second after every sentence.'
        : '2-Minute Structured Pitch: Deliver Situation -> Action -> Result with clear transitions and a steady 130-170 WPM cadence.'

  const shortPracticePlan = [
    'Day 1: Complete two 1-minute drills focusing on a clean opening sentence.',
    'Day 2: Repeat one 2-minute technical explanation and review highlighted filler words.',
    'Day 3: Run a 3-minute structured system or project walkthrough and compare your WPM trend.',
  ]

  return {
    source: 'rule_based',
    aiGenerated: false,
    label: 'Rule-Based Speaking Coach (Derived from Measured Metrics)',
    hasSpeechData: true,
    strengths: strengths.slice(0, 3),
    improvementSuggestions: improvementSuggestions.slice(0, 3),
    claritySuggestions: claritySuggestions.slice(0, 3),
    personalizedExercise,
    shortPracticePlan,
  }
}

export async function saveVoiceAnalysisResults(
  sessionId,
  payload,
  { aiClient = defaultAiService } = {}
) {
  const session = voiceSessionStore.get(sessionId)
  if (!session) {
    throw new ApiError(
      404,
      `Voice analysis session '${sessionId}' was not found.`,
      'VOICE_SESSION_NOT_FOUND'
    )
  }

  const speedClassification = classifySpeakingSpeed(payload.wpm)
  const sanitizedTranscript = String(payload.transcript || '')
    .replace(/<[^>]*>/g, '')
    .trim()

  const normalizedResults = {
    transcript: sanitizedTranscript,
    totalDurationSeconds: round1(payload.totalDurationSeconds),
    speakingDurationSeconds: round1(payload.speakingDurationSeconds),
    silenceDurationSeconds: round1(payload.silenceDurationSeconds),
    totalWords: payload.totalWords,
    wpm: round1(payload.wpm),
    speedClassification,
    recommendedRange: '130-170 WPM (coaching guideline, not a universal standard)',
    wpmSamples: payload.wpmSamples || [],
    wpmVariation: round1(payload.wpmVariation || 0),
    totalFillerCount: payload.totalFillerCount,
    fillerFrequencyPer100Words: round1(payload.fillerFrequencyPer100Words),
    fillerBreakdown: payload.fillerBreakdown || [],
    significantPauses: payload.significantPauses,
    longPauses: payload.longPauses,
    averagePauseDurationSeconds: round1(payload.averagePauseDurationSeconds),
    pauseTimeline: payload.pauseTimeline || [],
    rawAudioStored: false,
    disclaimer:
      'Speaking metrics are coaching estimates based on browser audio thresholds and speech recognition transcripts. No emotion, personality, or accent scoring is performed.',
  }

  let coachReport = buildRuleBasedCoachReport(
    normalizedResults,
    speedClassification
  )

  if (aiClient.isConfigured() && normalizedResults.totalWords > 0) {
    try {
      const completion = await aiClient.generateCompletion({
        systemPrompt: [
          'You are an objective verbal communication coach for InterviewIQ AI.',
          'Base advice ONLY on the measured speaking metrics provided.',
          'NEVER infer emotions, mental health, confidence, honesty, or personality from voice.',
          'NEVER penalize accents or rank candidates.',
          'Return strict JSON ONLY:',
          JSON.stringify({
            strengths: ['up to 3 strengths supported by metrics'],
            improvementSuggestions: ['up to 3 concrete pacing/clarity suggestions'],
            claritySuggestions: ['2 communication clarity suggestions'],
            personalizedExercise: 'one concrete speaking exercise',
            shortPracticePlan: ['2-3 short practice steps'],
          }),
        ].join('\n'),
        userPrompt: JSON.stringify({
          prompt: session.prompt,
          language: session.language,
          metrics: {
            wpm: normalizedResults.wpm,
            speedLabel: speedClassification.label,
            wpmVariation: normalizedResults.wpmVariation,
            totalWords: normalizedResults.totalWords,
            totalFillerCount: normalizedResults.totalFillerCount,
            fillerFrequencyPer100Words:
              normalizedResults.fillerFrequencyPer100Words,
            significantPauses: normalizedResults.significantPauses,
            longPauses: normalizedResults.longPauses,
            averagePauseDurationSeconds:
              normalizedResults.averagePauseDurationSeconds,
            speakingDurationSeconds: normalizedResults.speakingDurationSeconds,
          },
        }),
        temperature: 0.25,
      })

      const parsed = extractJsonObject(completion.rawText)
      const valid = aiCoachReportSchema.safeParse(parsed)
      if (valid.success) {
        coachReport = {
          source: 'ai_assisted',
          aiGenerated: true,
          provider: completion.provider || aiClient.getStatus().provider,
          label: `AI Speaking Coach (${completion.provider || aiClient.getStatus().provider})`,
          hasSpeechData: true,
          ...valid.data,
        }
      }
    } catch {
      // Fall back cleanly to rule-based report derived from real metrics
    }
  }

  session.status = 'completed'
  session.results = normalizedResults
  session.coachReport = coachReport
  session.updatedAt = new Date().toISOString()
  void syncVoiceSessionToDatabase(session)

  return session
}

export function listVoiceAnalysisSessions({ page = 1, limit = 20 } = {}) {
  const all = Array.from(voiceSessionStore.values())
    .filter((s) => s.status === 'completed' && s.results)
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .map((s) => ({
      sessionId: s.sessionId,
      mode: s.mode,
      prompt: s.prompt,
      targetDurationSeconds: s.targetDurationSeconds,
      language: s.language,
      wpm: s.results.wpm,
      speedLabel: s.results.speedClassification.label,
      totalWords: s.results.totalWords,
      totalFillerCount: s.results.totalFillerCount,
      fillerFrequencyPer100Words: s.results.fillerFrequencyPer100Words,
      significantPauses: s.results.significantPauses,
      speakingDurationSeconds: s.results.speakingDurationSeconds,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }))

  const totalItems = all.length
  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  const start = (page - 1) * limit
  return {
    items: all.slice(start, start + limit),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasMore: page < totalPages,
    },
  }
}

export function getVoiceAnalysisSessionById(sessionId) {
  const session = voiceSessionStore.get(sessionId)
  if (!session) {
    throw new ApiError(
      404,
      `Voice analysis session '${sessionId}' was not found.`,
      'VOICE_SESSION_NOT_FOUND'
    )
  }
  return session
}

export function getVoiceAnalysisOverview() {
  const completed = Array.from(voiceSessionStore.values())
    .filter((s) => s.status === 'completed' && s.results)
    .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))

  if (completed.length === 0) {
    return {
      hasData: false,
      totalSessions: 0,
      averageWpm: null,
      averageFillerFrequency: null,
      averagePauseDurationSeconds: null,
      totalSpeakingMinutes: 0,
      trendSeries: [],
    }
  }

  const withWords = completed.filter((s) => s.results.totalWords > 0)
  const averageWpm =
    withWords.length > 0
      ? round1(
          withWords.reduce((sum, s) => sum + s.results.wpm, 0) / withWords.length
        )
      : null

  const averageFillerFrequency =
    withWords.length > 0
      ? round1(
          withWords.reduce(
            (sum, s) => sum + s.results.fillerFrequencyPer100Words,
            0
          ) / withWords.length
        )
      : null

  const averagePauseDurationSeconds = round1(
    completed.reduce(
      (sum, s) => sum + s.results.averagePauseDurationSeconds,
      0
    ) / completed.length
  )

  const totalSpeakingSeconds = completed.reduce(
    (sum, s) => sum + s.results.speakingDurationSeconds,
    0
  )

  const trendSeries = completed.map((s, idx) => ({
    sessionId: s.sessionId,
    label: `#${idx + 1} (${Math.round(s.targetDurationSeconds / 60)}m)`,
    wpm: s.results.wpm,
    fillerFrequency: s.results.fillerFrequencyPer100Words,
    significantPauses: s.results.significantPauses,
    date: s.updatedAt,
  }))

  return {
    hasData: true,
    totalSessions: completed.length,
    averageWpm,
    averageFillerFrequency,
    averagePauseDurationSeconds,
    totalSpeakingMinutes: round1(totalSpeakingSeconds / 60),
    trendSeries,
  }
}

export function clearVoiceSessionsForTesting() {
  voiceSessionStore.clear()
}
