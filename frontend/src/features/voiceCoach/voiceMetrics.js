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

function round1(val) {
  return Math.round(val * 10) / 10
}

export function classifyWpm(wpm) {
  if (!wpm || wpm <= 0) {
    return {
      label: 'No Speech Measured',
      tone: 'planned',
      tip: 'Speak aloud or review your transcript to calculate words per minute.',
    }
  }
  if (wpm < 100) {
    return {
      label: 'Slow',
      tone: 'warning',
      tip: 'Below 100 WPM (guideline). Try connecting short clauses smoothly.',
    }
  }
  if (wpm < 130) {
    return {
      label: 'Moderate-slow',
      tone: 'isolated',
      tip: '100-130 WPM (guideline). Steady delivery; keep energy consistent.',
    }
  }
  if (wpm <= 170) {
    return {
      label: 'Comfortable',
      tone: 'success',
      tip: '130-170 WPM (recommended coaching guideline range for clarity).',
    }
  }
  if (wpm <= 190) {
    return {
      label: 'Fast',
      tone: 'warning',
      tip: '170-190 WPM (guideline). Add brief pauses after key technical points.',
    }
  }
  return {
    label: 'Very fast',
    tone: 'danger',
    tip: 'Above 190 WPM (guideline). Slow slightly on complex terms to aid comprehension.',
  }
}

export function analyzeFillersInText(transcript) {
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
  const totalFillerCount = fillerBreakdown.reduce((s, item) => s + item.count, 0)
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

export function segmentTranscriptWithFillers(transcript) {
  const text = String(transcript || '')
  if (!text) return []

  const pattern = /\b(you know|i mean|um|uh|like|actually|basically|so)\b/gi
  const segments = []
  let lastIndex = 0
  let match = pattern.exec(text)

  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: text.slice(lastIndex, match.index),
        isFiller: false,
        phrase: null,
      })
    }
    segments.push({
      text: match[0],
      isFiller: true,
      phrase: match[0].toLowerCase(),
    })
    lastIndex = match.index + match[0].length
    match = pattern.exec(text)
  }

  if (lastIndex < text.length) {
    segments.push({
      text: text.slice(lastIndex),
      isFiller: false,
      phrase: null,
    })
  }

  return segments
}

export function computeWpmVariation(samples) {
  if (!Array.isArray(samples) || samples.length < 2) return 0
  const mean = samples.reduce((s, v) => s + v, 0) / samples.length
  const variance =
    samples.reduce((s, v) => s + (v - mean) ** 2, 0) / samples.length
  return round1(Math.sqrt(variance))
}

export function computeSpeakingMetrics(
  transcript,
  totalDurationSeconds,
  wpmSamples = []
) {
  const fillerStats = analyzeFillersInText(transcript)
  const safeDuration = Math.max(0, Number(totalDurationSeconds) || 0)
  const wpm =
    fillerStats.totalWords > 0 && safeDuration > 0
      ? round1(fillerStats.totalWords / (safeDuration / 60))
      : 0

  return {
    ...fillerStats,
    wpm: Math.min(450, wpm),
    wpmVariation: computeWpmVariation(wpmSamples),
    speedClassification: classifyWpm(wpm),
  }
}

export function createPauseTracker(customThresholds = {}) {
  const thresholds = { ...DEFAULT_PAUSE_THRESHOLDS, ...customThresholds }
  let startTimeMs = null
  let lastTimeMs = null
  let currentType = null
  let segmentStartMs = null
  const intervals = []

  const closeCurrentSegment = (endMs) => {
    if (!currentType || segmentStartMs === null || startTimeMs === null) return
    const durationMs = Math.max(0, endMs - segmentStartMs)
    if (durationMs < 80) return

    const isSig =
      currentType === 'silence' &&
      durationMs >= thresholds.significantPauseMinMs
    const isLong =
      currentType === 'silence' && durationMs >= thresholds.longPauseMinMs

    intervals.push({
      type: currentType,
      startSec: round1((segmentStartMs - startTimeMs) / 1000),
      endSec: round1((endMs - startTimeMs) / 1000),
      durationMs: Math.round(durationMs),
      isSignificantPause: isSig,
      isLongPause: isLong,
    })
  }

  const pushFrame = (volume, nowMs = Date.now()) => {
    if (startTimeMs === null) {
      startTimeMs = nowMs
      lastTimeMs = nowMs
      currentType =
        volume >= thresholds.silenceVolumeThreshold ? 'speaking' : 'silence'
      segmentStartMs = nowMs
      return { isSpeakingNow: currentType === 'speaking' }
    }

    const nextType =
      volume >= thresholds.silenceVolumeThreshold ? 'speaking' : 'silence'
    if (nextType !== currentType) {
      closeCurrentSegment(nowMs)
      currentType = nextType
      segmentStartMs = nowMs
    }

    lastTimeMs = nowMs
    return { isSpeakingNow: currentType === 'speaking' }
  }

  const finalize = (endMs = Date.now()) => {
    if (startTimeMs === null) {
      return {
        speakingDurationSeconds: 0,
        silenceDurationSeconds: 0,
        significantPauses: 0,
        longPauses: 0,
        averagePauseDurationSeconds: 0,
        pauseTimeline: [],
      }
    }

    const safeEnd = Math.max(endMs, lastTimeMs || startTimeMs)
    closeCurrentSegment(safeEnd)
    currentType = null

    let speakingMs = 0
    let silenceMs = 0
    let significantPauses = 0
    let longPauses = 0
    const sigPauseDurations = []

    for (const item of intervals) {
      if (item.type === 'speaking') {
        speakingMs += item.durationMs
      } else {
        silenceMs += item.durationMs
        if (item.isSignificantPause) {
          significantPauses += 1
          sigPauseDurations.push(item.durationMs)
        }
        if (item.isLongPause) {
          longPauses += 1
        }
      }
    }

    const averagePauseDurationSeconds =
      sigPauseDurations.length > 0
        ? round1(
            sigPauseDurations.reduce((s, d) => s + d, 0) /
              sigPauseDurations.length /
              1000
          )
        : 0

    return {
      speakingDurationSeconds: round1(speakingMs / 1000),
      silenceDurationSeconds: round1(silenceMs / 1000),
      significantPauses,
      longPauses,
      averagePauseDurationSeconds,
      pauseTimeline: [...intervals],
    }
  }

  return {
    thresholds,
    pushFrame,
    finalize,
  }
}
