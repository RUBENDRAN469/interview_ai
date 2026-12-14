import {
  AlertCircle,
  Clock,
  History,
  Mic,
  MicOff,
  Save,
  Shuffle,
  TrendingUp,
  Volume2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AudioVisualizer } from '../components/interviewer/AudioVisualizer'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { FillerWordAnalyticsCard } from '../components/voiceCoach/FillerWordAnalyticsCard'
import { PauseTimelineCard } from '../components/voiceCoach/PauseTimelineCard'
import { SpeakingCoachReportCard } from '../components/voiceCoach/SpeakingCoachReportCard'
import { SpeakingSpeedGauge } from '../components/voiceCoach/SpeakingSpeedGauge'
import {
  CHALLENGE_DURATIONS,
  getRandomPracticePrompt,
} from '../features/voiceCoach/practicePrompts'
import {
  DEFAULT_PAUSE_THRESHOLDS,
  computeSpeakingMetrics,
  createPauseTracker,
} from '../features/voiceCoach/voiceMetrics'
import { MicrophoneService } from '../services/MicrophoneService'
import { SpeechRecognitionService } from '../services/SpeechRecognitionService'
import {
  createVoiceSession,
  fetchVoiceOverview,
  fetchVoiceSessionDetail,
  fetchVoiceSessions,
  submitVoiceSessionResults,
} from '../services/voiceAnalysisService'

function formatClock(seconds) {
  const safe = Math.max(0, Math.round(seconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function VoiceCoachPage() {
  const [activePrompt, setActivePrompt] = useState(() =>
    getRandomPracticePrompt()
  )
  const [targetSeconds, setTargetSeconds] = useState(60)
  const [remainingSeconds, setRemainingSeconds] = useState(60)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const [isRecording, setIsRecording] = useState(false)
  const [isSpeakingNow, setIsSpeakingNow] = useState(false)
  const [audioVolume, setAudioVolume] = useState(0)
  const [audioBars, setAudioBars] = useState(null)
  const [audioAlert, setAudioAlert] = useState(null)

  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [wpmSamples, setWpmSamples] = useState([])
  const [pauseSummary, setPauseSummary] = useState({
    speakingDurationSeconds: 0,
    silenceDurationSeconds: 0,
    significantPauses: 0,
    longPauses: 0,
    averagePauseDurationSeconds: 0,
    pauseTimeline: [],
  })

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [activeReportSession, setActiveReportSession] = useState(null)

  const [historySessions, setHistorySessions] = useState([])
  const [overview, setOverview] = useState(null)

  const micRef = useRef(null)
  const recRef = useRef(null)
  const pauseTrackerRef = useRef(null)
  const transcriptRef = useRef('')
  const elapsedRef = useRef(0)

  const micSupported = useMemo(() => MicrophoneService.isSupported(), [])
  const sttSupported = useMemo(() => SpeechRecognitionService.isSupported(), [])

  useEffect(() => {
    transcriptRef.current = transcript
  }, [transcript])

  useEffect(() => {
    elapsedRef.current = elapsedSeconds
  }, [elapsedSeconds])

  const loadHistoryData = useCallback(async () => {
    const [sessRes, ovRes] = await Promise.all([
      fetchVoiceSessions(),
      fetchVoiceOverview(),
    ])
    if (sessRes.ok) {
      setHistorySessions(sessRes.data?.sessions || [])
    }
    if (ovRes.ok) {
      setOverview(ovRes.data)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchVoiceSessions(), fetchVoiceOverview()]).then(
      ([sessRes, ovRes]) => {
        if (cancelled) return
        if (sessRes.ok) setHistorySessions(sessRes.data?.sessions || [])
        if (ovRes.ok) setOverview(ovRes.data)
      }
    )
    return () => {
      cancelled = true
    }
  }, [])

  const stopPracticeRecording = useCallback(async () => {
    setIsRecording(false)
    setIsSpeakingNow(false)
    setInterimTranscript('')

    if (recRef.current) {
      recRef.current.stop()
      recRef.current = null
    }
    if (micRef.current) {
      await micRef.current.stop()
      micRef.current = null
    }
    if (pauseTrackerRef.current) {
      const finalPauses = pauseTrackerRef.current.finalize(Date.now())
      setPauseSummary(finalPauses)
      pauseTrackerRef.current = null
    }
    setAudioVolume(0)
    setAudioBars(null)
  }, [])

  // Countdown + WPM sampling timer while recording
  useEffect(() => {
    if (!isRecording) return undefined
    const id = setInterval(() => {
      setElapsedSeconds((prev) => {
        const nextElapsed = prev + 1
        if (nextElapsed % 5 === 0) {
          const words = transcriptRef.current.trim()
            ? transcriptRef.current.trim().split(/\s+/).length
            : 0
          const instantWpm = Math.min(
            450,
            Math.round(words / (nextElapsed / 60))
          )
          setWpmSamples((samples) => [...samples, instantWpm])
        }
        return nextElapsed
      })

      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          stopPracticeRecording()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(id)
  }, [isRecording, stopPracticeRecording])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recRef.current) {
        recRef.current.stop()
        recRef.current = null
      }
      if (micRef.current) {
        micRef.current.stop()
        micRef.current = null
      }
    }
  }, [])

  const liveMetrics = useMemo(
    () =>
      computeSpeakingMetrics(
        transcript,
        elapsedSeconds > 0
          ? elapsedSeconds
          : pauseSummary.speakingDurationSeconds +
              pauseSummary.silenceDurationSeconds,
        wpmSamples
      ),
    [transcript, elapsedSeconds, pauseSummary, wpmSamples]
  )

  async function handleStartPractice() {
    setAudioAlert(null)
    setSaveError(null)
    setActiveReportSession(null)
    setTranscript('')
    setInterimTranscript('')
    setElapsedSeconds(0)
    setRemainingSeconds(targetSeconds)
    setWpmSamples([])
    setPauseSummary({
      speakingDurationSeconds: 0,
      silenceDurationSeconds: 0,
      significantPauses: 0,
      longPauses: 0,
      averagePauseDurationSeconds: 0,
      pauseTimeline: [],
    })

    const tracker = createPauseTracker(DEFAULT_PAUSE_THRESHOLDS)
    pauseTrackerRef.current = tracker

    const micSession = MicrophoneService.createSession()
    micRef.current = micSession

    const micRes = await micSession.start({
      onAudioFrame: ({ volume, bars }) => {
        setAudioVolume(volume)
        setAudioBars(bars)
        const state = tracker.pushFrame(volume, Date.now())
        setIsSpeakingNow(state.isSpeakingNow)
      },
      onError: (msg) => {
        setAudioAlert(msg)
      },
    })

    if (!micRes.ok) {
      micRef.current = null
      pauseTrackerRef.current = null
      return
    }

    setIsRecording(true)

    if (sttSupported) {
      const rec = SpeechRecognitionService.createSession()
      recRef.current = rec
      rec.start({
        language: 'English',
        onFinalChunk: (chunk) => {
          setTranscript((prev) => {
            const sep = prev && !/\s$/.test(prev) ? ' ' : ''
            return `${prev}${sep}${chunk}`
          })
        },
        onInterimChange: (interim) => setInterimTranscript(interim),
        onSilence: (msg) => setAudioAlert(msg),
        onError: (msg) => setAudioAlert(msg),
      })
    } else {
      setAudioAlert(
        'Microphone volume & pause detection are active, but Web Speech API transcription is unavailable in this browser. You can edit/type the transcript below.'
      )
    }
  }

  function handleSelectChallenge(seconds) {
    if (isRecording) return
    setTargetSeconds(seconds)
    setRemainingSeconds(seconds)
  }

  async function handleSaveAndAnalyze() {
    if (isRecording) {
      await stopPracticeRecording()
    }
    setSaveError(null)
    setSaving(true)

    const totalDur = Math.max(
      elapsedSeconds,
      pauseSummary.speakingDurationSeconds + pauseSummary.silenceDurationSeconds,
      liveMetrics.totalWords > 0 ? 1 : 0
    )
    const speakingDur =
      pauseSummary.speakingDurationSeconds > 0
        ? Math.min(totalDur, pauseSummary.speakingDurationSeconds)
        : liveMetrics.totalWords > 0
          ? totalDur
          : 0
    const silenceDur = Math.max(
      0,
      Math.round((totalDur - speakingDur) * 10) / 10
    )

    const createRes = await createVoiceSession({
      mode: 'practice',
      prompt: activePrompt.prompt,
      targetDurationSeconds: targetSeconds,
      language: 'English',
      thresholds: DEFAULT_PAUSE_THRESHOLDS,
    })

    if (!createRes.ok) {
      setSaving(false)
      setSaveError(createRes.error)
      return
    }

    const sessionId = createRes.data.sessionId
    const submitRes = await submitVoiceSessionResults(sessionId, {
      transcript: transcript.trim(),
      totalDurationSeconds: totalDur,
      speakingDurationSeconds: speakingDur,
      silenceDurationSeconds: silenceDur,
      totalWords: liveMetrics.totalWords,
      wpm: liveMetrics.wpm,
      wpmSamples,
      wpmVariation: liveMetrics.wpmVariation,
      totalFillerCount: liveMetrics.totalFillerCount,
      fillerFrequencyPer100Words: liveMetrics.fillerFrequencyPer100Words,
      fillerBreakdown: liveMetrics.fillerBreakdown,
      significantPauses: pauseSummary.significantPauses,
      longPauses: pauseSummary.longPauses,
      averagePauseDurationSeconds: pauseSummary.averagePauseDurationSeconds,
      pauseTimeline: pauseSummary.pauseTimeline,
    })

    setSaving(false)
    if (!submitRes.ok) {
      setSaveError(submitRes.error)
      return
    }

    setActiveReportSession(submitRes.data)
    await loadHistoryData()
  }

  async function handleOpenHistoryReport(sessionId) {
    const res = await fetchVoiceSessionDetail(sessionId)
    if (res.ok) {
      setActiveReportSession(res.data)
    }
  }

  return (
    <div className="space-y-6">
      {/* Practice Challenge Header & Prompt */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F6FF]/8 pb-4">
          <SectionHeader
            title="AI Speaking Coach & Practice Studio"
            subtitle="Measure speaking speed, filler words, and pause intervals in real time without uploading raw audio"
            badge={<StatusBadge variant="isolated" label="Privacy-First · No Audio Stored" />}
          />

          <SecondaryButton
            disabled={isRecording}
            onClick={() => setActivePrompt(getRandomPracticePrompt(activePrompt.id))}
          >
            <Shuffle className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <span>New Random Prompt</span>
          </SecondaryButton>
        </div>

        {/* Challenge Durations */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Speaking challenge duration"
          >
            {CHALLENGE_DURATIONS.map((ch) => (
              <button
                key={ch.seconds}
                type="button"
                disabled={isRecording}
                onClick={() => handleSelectChallenge(ch.seconds)}
                aria-pressed={targetSeconds === ch.seconds}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  targetSeconds === ch.seconds
                    ? 'border-[#8157F5] bg-[#8157F5]/20 text-[#F4F6FF]'
                    : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#F4F6FF]/10 bg-[#10182B] px-4 py-2">
            <Clock className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <div>
              <span className="block font-mono text-lg font-bold tabular-nums text-[#F4F6FF]">
                {formatClock(remainingSeconds)}
              </span>
              <span className="block text-[10px] text-[#9BA7C0]">
                Elapsed: {formatClock(elapsedSeconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Active Practice Prompt */}
        <div className="mt-4 rounded-2xl border border-[#8157F5]/30 bg-[#10182B]/85 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#32C5F4]">
              {activePrompt.category} Speaking Prompt
            </span>
          </div>
          <p className="mt-1.5 text-sm font-semibold text-[#F4F6FF] sm:text-base">
            “{activePrompt.prompt}”
          </p>
        </div>
      </GlassCard>

      {/* Live Voice Activity & Transcript Editor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live Audio Monitor */}
        <GlassCard className="flex flex-col justify-between gap-5 p-6 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge
                variant={
                  isRecording
                    ? isSpeakingNow
                      ? 'success'
                      : 'warning'
                    : 'planned'
                }
                label={
                  isRecording
                    ? isSpeakingNow
                      ? 'Speaking Detected'
                      : 'Silence Interval'
                    : 'Standby'
                }
                pulse={isRecording}
              />
              <span className="font-mono text-xs text-[#9BA7C0]">
                {micSupported ? 'Web Audio Ready' : 'Mic API Unavailable'}
              </span>
            </div>

            <div className="mt-5 flex justify-center">
              <AudioVisualizer
                state={isRecording ? 'listening' : 'idle'}
                bars={audioBars}
              />
            </div>

            {/* Volume Meter */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] text-[#9BA7C0]">
                <span className="flex items-center gap-1">
                  <Volume2 className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
                  Live Microphone Volume
                </span>
                <span className="font-mono text-[#F4F6FF]">
                  {Math.round(audioVolume * 100)}%
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#10182B]">
                <div
                  style={{ width: `${Math.min(100, Math.round(audioVolume * 100))}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#8157F5] to-[#32C5F4] transition-all duration-75"
                />
              </div>
            </div>

            {audioAlert && (
              <div
                role="alert"
                className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-3.5 py-2.5 text-xs text-[#F4F6FF]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" aria-hidden="true" />
                  <span>{audioAlert}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAudioAlert(null)}
                  aria-label="Dismiss audio notice"
                  className="text-[#9BA7C0] hover:text-[#F4F6FF]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#F4F6FF]/8 pt-4">
            {!isRecording ? (
              <PrimaryButton onClick={handleStartPractice} className="flex-1">
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Start Practice</span>
              </PrimaryButton>
            ) : (
              <button
                type="button"
                onClick={stopPracticeRecording}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/20 px-4 py-2 text-sm font-semibold text-[#F4F6FF] hover:bg-[#EF4444]/30"
              >
                <MicOff className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
                <span>Stop Recording</span>
              </button>
            )}
          </div>
        </GlassCard>

        {/* Editable Transcript Workspace */}
        <GlassCard className="flex flex-col justify-between p-6 lg:col-span-7">
          <div>
            <SectionHeader
              title="Live & Editable Transcript"
              subtitle="Correct speech-recognition errors before saving your coaching report"
              className="mb-3"
            />

            {interimTranscript && (
              <p
                aria-live="polite"
                className="mb-2 rounded-xl border border-[#32C5F4]/25 bg-[#32C5F4]/10 px-3 py-2 text-xs italic text-[#32C5F4]"
              >
                {interimTranscript}
              </p>
            )}

            <label htmlFor="voice-coach-transcript" className="sr-only">
              Practice transcript editor
            </label>
            <textarea
              id="voice-coach-transcript"
              rows={7}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your spoken response streams here automatically. You can also edit or type directly to compute filler counts and speaking speed..."
              className="w-full resize-y rounded-2xl border border-[#F4F6FF]/12 bg-[#0B1020] p-4 text-sm leading-relaxed text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:border-[#32C5F4] focus:outline-none"
            />
          </div>

          {saveError && (
            <p role="alert" className="mt-3 text-xs font-medium text-[#EF4444]">
              {saveError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F6FF]/8 pt-4">
            <span className="text-xs text-[#9BA7C0]">
              {liveMetrics.totalWords} words · {liveMetrics.totalFillerCount}{' '}
              fillers detected
            </span>
            <PrimaryButton
              onClick={handleSaveAndAnalyze}
              disabled={saving}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {saving ? 'Generating Report...' : 'Save & Generate Coach Report'}
              </span>
            </PrimaryButton>
          </div>
        </GlassCard>
      </div>

      {/* Real-time Speaking Speed + Filler Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SpeakingSpeedGauge
          wpm={liveMetrics.wpm}
          wpmVariation={liveMetrics.wpmVariation}
          totalWords={liveMetrics.totalWords}
          speakingDurationSeconds={pauseSummary.speakingDurationSeconds || elapsedSeconds}
        />

        <FillerWordAnalyticsCard
          transcript={transcript}
          totalWords={liveMetrics.totalWords}
          totalFillerCount={liveMetrics.totalFillerCount}
          fillerFrequencyPer100Words={liveMetrics.fillerFrequencyPer100Words}
          fillerBreakdown={liveMetrics.fillerBreakdown}
        />
      </div>

      {/* Pause & Silence Timeline */}
      <PauseTimelineCard
        totalDurationSeconds={
          elapsedSeconds ||
          pauseSummary.speakingDurationSeconds + pauseSummary.silenceDurationSeconds
        }
        speakingDurationSeconds={pauseSummary.speakingDurationSeconds}
        silenceDurationSeconds={pauseSummary.silenceDurationSeconds}
        significantPauses={pauseSummary.significantPauses}
        longPauses={pauseSummary.longPauses}
        averagePauseDurationSeconds={pauseSummary.averagePauseDurationSeconds}
        pauseTimeline={pauseSummary.pauseTimeline}
        thresholds={DEFAULT_PAUSE_THRESHOLDS}
      />

      {/* Saved Speaking Coach Report */}
      {activeReportSession && (
        <SpeakingCoachReportCard session={activeReportSession} />
      )}

      {/* Progress Chart & Practice History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-6 lg:col-span-6">
          <SectionHeader
            title="Speaking Progress Over Time"
            subtitle="Real WPM and filler frequency across saved sessions"
            className="mb-4"
          />

          {overview?.trendSeries?.length > 0 ? (
            <div className="h-64 w-full" aria-label="Speaking progress line chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overview.trendSeries}>
                  <CartesianGrid
                    stroke="rgba(244,246,255,0.06)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis dataKey="label" stroke="#9BA7C0" fontSize={11} />
                  <YAxis stroke="#9BA7C0" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1020',
                      borderColor: 'rgba(244,246,255,0.14)',
                      borderRadius: '12px',
                      color: '#F4F6FF',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="wpm"
                    name="WPM"
                    stroke="#32C5F4"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="fillerFrequency"
                    name="Fillers / 100w"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No saved speaking sessions yet"
              description="Complete and save a speaking challenge above to compare your real WPM and filler trends."
            />
          )}
        </GlassCard>

        <GlassCard className="p-6 lg:col-span-6">
          <SectionHeader
            title="Previous Practice Sessions"
            subtitle="Click any saved session to reopen its Speaking Coach Report"
            className="mb-4"
          />

          {historySessions.length > 0 ? (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {historySessions.map((item) => (
                <button
                  key={item.sessionId}
                  type="button"
                  onClick={() => handleOpenHistoryReport(item.sessionId)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-3.5 text-left transition hover:border-[#32C5F4]/45"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#F4F6FF]">
                      {item.prompt}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#9BA7C0]">
                      {item.wpm} WPM ({item.speedLabel}) · {item.totalFillerCount}{' '}
                      fillers · {item.significantPauses} pauses
                    </p>
                  </div>
                  <StatusBadge
                    variant="isolated"
                    label={`${Math.round(item.targetDurationSeconds / 60)}m`}
                  />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={History}
              title="Practice history is empty"
              description="Saved speaking drills appear here for repeatable comparison."
            />
          )}
        </GlassCard>
      </div>
    </div>
  )
}
