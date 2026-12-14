import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Info,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnswerStructureBuilder } from '../components/copilot/AnswerStructureBuilder'
import { CopilotChatPanel } from '../components/copilot/CopilotChatPanel'
import { TechnicalExplainerPanel } from '../components/copilot/TechnicalExplainerPanel'
import { EvaluationResultsPanel } from '../components/evaluation/EvaluationResultsPanel'
import { AIInterviewerAvatar } from '../components/interviewer/AIInterviewerAvatar'
import { AnswerWorkspace } from '../components/interviewer/AnswerWorkspace'
import { AudioVisualizer } from '../components/interviewer/AudioVisualizer'
import { AvatarStateIndicator } from '../components/interviewer/AvatarStateIndicator'
import { InterviewCompletionCard } from '../components/interviewer/InterviewCompletionCard'
import { InterviewerControls } from '../components/interviewer/InterviewerControls'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useToast } from '../components/ui/toastContext'
import { loadActiveConfiguration, loadResumeAnalysisSession } from '../features/interviewSetup/storage'
import {
  DEFAULT_PAUSE_THRESHOLDS,
  computeSpeakingMetrics,
  createPauseTracker,
} from '../features/voiceCoach/voiceMetrics'
import { MicrophoneService } from '../services/MicrophoneService'
import { SpeechRecognitionService } from '../services/SpeechRecognitionService'
import { SpeechService } from '../services/SpeechService'
import {
  fetchInterviewEvaluations,
  requestAnswerEvaluation,
} from '../services/evaluationService'
import {
  fetchInterviewProgress,
  submitInterviewAnswer,
} from '../services/interviewService'
import {
  fetchInterviewQuestions,
  generatePersonalizedQuestionsRequest,
  requestAdaptiveFollowUp,
} from '../services/questionService'

const FALLBACK_DEMO_SETUP = {
  configurationId: 'demo_preview_session',
  configuration: {
    role: 'MERN Stack Developer',
    experience: 'Fresher',
    interviewType: 'Technical',
    difficulty: 'Medium',
    duration: 20,
    questionCount: 5,
    language: 'English',
    personality: 'Professional Recruiter',
    jobDescription: '',
    resumeAttached: false,
  },
}

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function InterviewRoomPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const persistedSetup =
    location.state?.validatedSetup || loadActiveConfiguration()

  const [useDemoFallback, setUseDemoFallback] = useState(false)
  const activeSetup = persistedSetup?.configuration
    ? persistedSetup
    : useDemoFallback
      ? FALLBACK_DEMO_SETUP
      : null

  const config = activeSetup?.configuration || null
  const interviewId = activeSetup?.configurationId || 'demo_preview_session'

  // Questions & Progress state
  const [questions, setQuestions] = useState([])
  const [questionsLoaded, setQuestionsLoaded] = useState(false)
  const [questionsNotice, setQuestionsNotice] = useState(null)
  const [questionIndex, setQuestionIndex] = useState(0)

  const [submittedByQuestionId, setSubmittedByQuestionId] = useState({})
  const [draftsByQuestionId, setDraftsByQuestionId] = useState({})
  const [inputMethodByQuestionId, setInputMethodByQuestionId] = useState({})
  const [recordingSecByQuestionId, setRecordingSecByQuestionId] = useState({})
  const [progress, setProgress] = useState(null)
  const [showCompletion, setShowCompletion] = useState(false)

  // Audio & Avatar state
  const [avatarState, setAvatarState] = useState('idle')
  const [audioLevel, setAudioLevel] = useState(0)
  const [audioBars, setAudioBars] = useState(null)
  const [isRecording, setIsRecording] = useState(false)
  const [micPermissionDenied, setMicPermissionDenied] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')

  const [muted, setMuted] = useState(false)
  const [speechPaused, setSpeechPaused] = useState(false)
  const [voices, setVoices] = useState(() => SpeechService.getVoices())
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('')
  const [audioAlert, setAudioAlert] = useState(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [exitWarningTarget, setExitWarningTarget] = useState(null)
  const [finishConfirmOpen, setFinishConfirmOpen] = useState(false)

  const [evaluationsByQuestionId, setEvaluationsByQuestionId] = useState({})
  const [evaluatingQuestionId, setEvaluatingQuestionId] = useState(null)
  const [evaluationErrorsByQuestionId, setEvaluationErrorsByQuestionId] =
    useState({})

  const [generatingAiQuestions, setGeneratingAiQuestions] = useState(false)
  const [aiQuestionMeta, setAiQuestionMeta] = useState(null)
  const [copilotOpen, setCopilotOpen] = useState(false)
  const [copilotTab, setCopilotTab] = useState('chat')
  const [followUpState, setFollowUpState] = useState({
    loading: false,
    data: null,
    error: null,
    dismissed: false,
  })

  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [timerRunning, setTimerRunning] = useState(true)
  const [voicePauseTotals, setVoicePauseTotals] = useState({
    speakingDurationSeconds: 0,
    silenceDurationSeconds: 0,
    significantPauses: 0,
    longPauses: 0,
    averagePauseDurationSeconds: 0,
    pauseTimeline: [],
  })

  const micSessionRef = useRef(null)
  const recognitionSessionRef = useRef(null)
  const pauseTrackerRef = useRef(null)
  const thinkingTimeoutRef = useRef(null)
  const currentQuestionIdRef = useRef(null)

  const speechSupported = useMemo(() => SpeechService.isSupported(), [])
  const recognitionSupported = useMemo(
    () => SpeechRecognitionService.isSupported(),
    []
  )

  const currentQuestion = questions[questionIndex] || null
  const activeQuestionId = currentQuestion?.id || null

  useEffect(() => {
    currentQuestionIdRef.current = activeQuestionId
  }, [activeQuestionId])

  const currentAnswerText = activeQuestionId
    ? draftsByQuestionId[activeQuestionId] ?? ''
    : ''
  const currentSubmittedRecord = activeQuestionId
    ? submittedByQuestionId[activeQuestionId] || null
    : null
  const currentInputMethod = activeQuestionId
    ? inputMethodByQuestionId[activeQuestionId] || 'text'
    : 'text'
  const currentRecordingSeconds = activeQuestionId
    ? recordingSecByQuestionId[activeQuestionId] || 0
    : 0

  const totalQuestionsCount = questions.length || config?.questionCount || 5
  const completedCount =
    progress?.completedCount ?? Object.keys(submittedByQuestionId).length
  const remainingCount = Math.max(0, totalQuestionsCount - completedCount)
  const progressPercent =
    totalQuestionsCount > 0
      ? Math.min(100, Math.round((completedCount / totalQuestionsCount) * 100))
      : 0

  const hasUnsavedDraft = useMemo(() => {
    return Object.entries(draftsByQuestionId).some(([qId, text]) => {
      const trimmed = (text || '').trim()
      if (!trimmed) return false
      const saved = submittedByQuestionId[qId]
      return !saved || saved.answerText !== trimmed
    })
  }, [draftsByQuestionId, submittedByQuestionId])

  const clearThinkingTimer = useCallback(() => {
    if (thinkingTimeoutRef.current !== null) {
      clearTimeout(thinkingTimeoutRef.current)
      thinkingTimeoutRef.current = null
    }
  }, [])

  const stopRecordingResources = useCallback(async () => {
    setIsRecording(false)
    setInterimTranscript('')

    if (recognitionSessionRef.current) {
      recognitionSessionRef.current.stop()
      recognitionSessionRef.current = null
    }

    if (micSessionRef.current) {
      await micSessionRef.current.stop()
      micSessionRef.current = null
    }

    if (pauseTrackerRef.current) {
      const finalized = pauseTrackerRef.current.finalize(Date.now())
      pauseTrackerRef.current = null
      setVoicePauseTotals((prev) => {
        const nextSpeaking =
          Math.round((prev.speakingDurationSeconds + finalized.speakingDurationSeconds) * 10) / 10
        const nextSilence =
          Math.round((prev.silenceDurationSeconds + finalized.silenceDurationSeconds) * 10) / 10
        const nextSig = prev.significantPauses + finalized.significantPauses
        const nextLong = prev.longPauses + finalized.longPauses
        const avgPause =
          nextSig > 0
            ? Math.round(
                ((prev.averagePauseDurationSeconds * prev.significantPauses +
                  finalized.averagePauseDurationSeconds * finalized.significantPauses) /
                  nextSig) *
                  10
              ) / 10
            : 0
        return {
          speakingDurationSeconds: nextSpeaking,
          silenceDurationSeconds: nextSilence,
          significantPauses: nextSig,
          longPauses: nextLong,
          averagePauseDurationSeconds: avgPause,
          pauseTimeline: [...prev.pauseTimeline, ...finalized.pauseTimeline].slice(-120),
        }
      })
    }

    setAudioLevel(0)
    setAudioBars(null)
  }, [])

  // Load questions and saved progress on setup mount
  useEffect(() => {
    if (!config) return undefined
    let cancelled = false

    Promise.all([
      fetchInterviewQuestions({
        category: config.interviewType,
        difficulty: config.difficulty,
        role: config.role,
        count: config.questionCount,
      }),
      fetchInterviewProgress(interviewId, config.questionCount),
      fetchInterviewEvaluations(interviewId),
    ]).then(([qRes, pRes, eRes]) => {
      if (cancelled) return

      setQuestions(qRes.questions || [])
      setQuestionsLoaded(true)
      if (!qRes.ok && qRes.error) {
        setQuestionsNotice(qRes.error)
      }

      if (pRes.ok && pRes.data) {
        setProgress(pRes.data)
        const submittedMap = {}
        const draftMap = {}
        const methodMap = {}
        const durationMap = {}

        for (const ans of pRes.data.answers || []) {
          submittedMap[ans.questionId] = ans
          draftMap[ans.questionId] = ans.answerText
          methodMap[ans.questionId] = ans.inputMethod || 'text'
          durationMap[ans.questionId] = ans.recordingDurationSeconds || 0
        }

        setSubmittedByQuestionId(submittedMap)
        setDraftsByQuestionId(draftMap)
        setInputMethodByQuestionId(methodMap)
        setRecordingSecByQuestionId(durationMap)
      }

      if (eRes.ok && Array.isArray(eRes.data?.evaluations)) {
        const evalMap = {}
        for (const ev of eRes.data.evaluations) {
          evalMap[ev.questionId] = ev
        }
        setEvaluationsByQuestionId(evalMap)
      }
    })

    return () => {
      cancelled = true
    }
  }, [config, interviewId])

  // Subscribe to browser SpeechSynthesis voice list updates
  useEffect(() => {
    const unsubscribe = SpeechService.subscribeVoicesChanged((nextVoices) => {
      setVoices(nextVoices)
    })
    return unsubscribe
  }, [])

  // Session timer
  useEffect(() => {
    if (!config || !timerRunning || showCompletion) return undefined
    const intervalId = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(intervalId)
  }, [config, timerRunning, showCompletion])

  // Recording duration counter for active question
  useEffect(() => {
    if (!isRecording || !activeQuestionId) return undefined
    const intervalId = setInterval(() => {
      setRecordingSecByQuestionId((prev) => ({
        ...prev,
        [activeQuestionId]: (prev[activeQuestionId] || 0) + 1,
      }))
    }, 1000)
    return () => clearInterval(intervalId)
  }, [isRecording, activeQuestionId])

  // Warn browser tab close/reload if unsaved draft exists
  useEffect(() => {
    if (!hasUnsavedDraft) return undefined
    const handleBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedDraft])

  // Guaranteed cleanup on unmount
  useEffect(() => {
    return () => {
      clearThinkingTimer()
      SpeechService.stop()
      if (recognitionSessionRef.current) {
        recognitionSessionRef.current.stop()
        recognitionSessionRef.current = null
      }
      if (micSessionRef.current) {
        micSessionRef.current.stop()
        micSessionRef.current = null
      }
    }
  }, [clearThinkingTimer])

  async function handleStartRecording() {
    if (!activeQuestionId) return
    clearThinkingTimer()
    SpeechService.stop()
    setSpeechPaused(false)
    setAudioAlert(null)
    setMicPermissionDenied(false)

    // 1. Request microphone & start Web Audio visualizer + pause tracker
    const tracker = createPauseTracker(DEFAULT_PAUSE_THRESHOLDS)
    pauseTrackerRef.current = tracker

    const micSession = MicrophoneService.createSession()
    micSessionRef.current = micSession

    const micResult = await micSession.start({
      onAudioFrame: ({ volume, bars }) => {
        setAudioLevel(volume)
        setAudioBars(bars)
        tracker.pushFrame(volume, Date.now())
      },
      onError: (message) => {
        setMicPermissionDenied(true)
        setAudioAlert(message)
      },
    })

    if (!micResult.ok) {
      micSessionRef.current = null
      pauseTrackerRef.current = null
      setAvatarState('idle')
      return
    }

    setIsRecording(true)
    setAvatarState('listening')

    // 2. Start Web Speech API live transcription where supported
    if (recognitionSupported) {
      const recSession = SpeechRecognitionService.createSession()
      recognitionSessionRef.current = recSession

      recSession.start({
        language: config?.language || 'English',
        onFinalChunk: (chunk) => {
          const targetId = currentQuestionIdRef.current
          if (!targetId) return

          setDraftsByQuestionId((prev) => {
            const existing = prev[targetId] || ''
            const separator = existing && !/\s$/.test(existing) ? ' ' : ''
            return {
              ...prev,
              [targetId]: `${existing}${separator}${chunk}`,
            }
          })

          setInputMethodByQuestionId((prev) => ({
            ...prev,
            [targetId]: prev[targetId] === 'text' ? 'mixed' : 'voice',
          }))
        },
        onInterimChange: (interim) => {
          setInterimTranscript(interim)
        },
        onSilence: (notice) => {
          setAudioAlert(notice)
        },
        onError: (msg) => {
          setAudioAlert(msg)
        },
      })
    } else {
      setAudioAlert(
        'Microphone visualizer is active, but live speech-to-text is unavailable in this browser. Type your answer in the editor below.'
      )
    }
  }

  async function handleStopRecording() {
    clearThinkingTimer()
    await stopRecordingResources()
    setAvatarState('thinking')

    thinkingTimeoutRef.current = setTimeout(() => {
      setAvatarState('idle')
      thinkingTimeoutRef.current = null
    }, 1400)
  }

  async function handleSpeakQuestion() {
    if (!currentQuestion) return
    clearThinkingTimer()
    await stopRecordingResources()
    setAudioAlert(null)
    setSpeechPaused(false)

    if (muted) {
      setAudioAlert('Interviewer audio is muted. Unmute to hear the question.')
      return
    }

    SpeechService.speak(currentQuestion.prompt, {
      voiceUri: selectedVoiceUri,
      language: config?.language || 'English',
      muted,
      onStart: () => {
        setSpeechPaused(false)
        setAvatarState('speaking')
      },
      onPause: () => {
        setSpeechPaused(true)
        setAvatarState('idle')
      },
      onResume: () => {
        setSpeechPaused(false)
        setAvatarState('speaking')
      },
      onEnd: () => {
        setSpeechPaused(false)
        setAvatarState('idle')
      },
      onError: (message) => {
        setSpeechPaused(false)
        setAvatarState('idle')
        setAudioAlert(message)
      },
    })
  }

  function handlePauseSpeech() {
    if (SpeechService.pause()) {
      setSpeechPaused(true)
      setAvatarState('idle')
    }
  }

  function handleResumeSpeech() {
    if (SpeechService.resume()) {
      setSpeechPaused(false)
      setAvatarState('speaking')
    }
  }

  function handleToggleMute() {
    setAudioAlert(null)
    setMuted((prev) => {
      const nextMuted = !prev
      if (nextMuted) {
        SpeechService.stop()
        setSpeechPaused(false)
        setAvatarState((curr) => (curr === 'speaking' ? 'idle' : curr))
      }
      return nextMuted
    })
  }

  async function handleNavigateQuestion(nextIndex) {
    if (nextIndex < 0 || nextIndex >= questions.length) return
    clearThinkingTimer()
    await stopRecordingResources()
    SpeechService.stop()
    setSpeechPaused(false)
    setAudioAlert(null)
    setSubmitError(null)
    setAvatarState('idle')
    setFollowUpState({ loading: false, data: null, error: null, dismissed: false })
    setQuestionIndex(nextIndex)
  }

  function handleAnswerChange(nextText) {
    if (!activeQuestionId) return
    setSubmitError(null)
    setDraftsByQuestionId((prev) => ({
      ...prev,
      [activeQuestionId]: nextText,
    }))
    setInputMethodByQuestionId((prev) => {
      const existing = prev[activeQuestionId]
      return {
        ...prev,
        [activeQuestionId]: existing === 'voice' ? 'mixed' : existing || 'text',
      }
    })
  }

  function handleClearAnswer() {
    if (!activeQuestionId) return
    setSubmitError(null)
    setDraftsByQuestionId((prev) => ({
      ...prev,
      [activeQuestionId]: '',
    }))
    setInputMethodByQuestionId((prev) => ({
      ...prev,
      [activeQuestionId]: 'text',
    }))
  }

  async function handleSubmitAnswer() {
    if (!currentQuestion || isSubmitting) return
    const trimmed = currentAnswerText.trim()
    if (!trimmed) return

    setSubmitError(null)
    setIsSubmitting(true)

    if (isRecording) {
      await stopRecordingResources()
    }
    SpeechService.stop()
    setSpeechPaused(false)
    setAvatarState('thinking')

    const res = await submitInterviewAnswer(interviewId, {
      questionId: currentQuestion.id,
      questionNumber: currentQuestion.number || questionIndex + 1,
      questionPrompt: currentQuestion.prompt,
      category: currentQuestion.category || config.interviewType,
      role: config.role,
      experience: config.experience,
      difficulty: currentQuestion.difficulty || config.difficulty,
      answerText: trimmed,
      inputMethod: currentInputMethod,
      recordingDurationSeconds: currentRecordingSeconds,
      totalQuestions: totalQuestionsCount,
    })

    setIsSubmitting(false)
    setAvatarState('idle')

    if (!res.ok) {
      setSubmitError(res.error)
      return
    }

    const savedAnswer = res.data.answer
    const nextProgress = res.data.progress

    setSubmittedByQuestionId((prev) => ({
      ...prev,
      [currentQuestion.id]: savedAnswer,
    }))
    setDraftsByQuestionId((prev) => ({
      ...prev,
      [currentQuestion.id]: savedAnswer.answerText,
    }))
    setProgress(nextProgress)
    showToast({
      title: `Question ${questionIndex + 1} answer saved`,
      description: 'You can evaluate this answer with AI or continue to the next prompt.',
      variant: 'success',
    })

    if (savedAnswer.evaluationStatus === 'pending') {
      setEvaluationsByQuestionId((prev) => {
        const next = { ...prev }
        delete next[currentQuestion.id]
        return next
      })
    }

    const isLastQuestion = questionIndex === questions.length - 1
    if (isLastQuestion && nextProgress?.isComplete) {
      setShowCompletion(true)
    }
  }

  async function handleEvaluateAnswer(answerRecord) {
    if (!answerRecord || evaluatingQuestionId) return
    const qId = answerRecord.questionId

    setEvaluationErrorsByQuestionId((prev) => {
      const next = { ...prev }
      delete next[qId]
      return next
    })
    setEvaluatingQuestionId(qId)
    setAvatarState('thinking')

    const res = await requestAnswerEvaluation(
      interviewId,
      answerRecord.answerId || qId,
      {
        role: config.role,
        experience: config.experience,
        category: answerRecord.category || config.interviewType,
        difficulty: config.difficulty,
        language: config.language,
        personality: config.personality,
      }
    )

    setEvaluatingQuestionId(null)
    setAvatarState('idle')

    if (!res.ok) {
      setEvaluationErrorsByQuestionId((prev) => ({
        ...prev,
        [qId]: res.error,
      }))
      return
    }

    const savedEval = res.data?.evaluation
    if (savedEval) {
      setEvaluationsByQuestionId((prev) => ({
        ...prev,
        [qId]: savedEval,
      }))
    }
  }

  async function handleGeneratePersonalizedQuestions() {
    if (!config || generatingAiQuestions) return
    setGeneratingAiQuestions(true)
    setQuestionsNotice(null)

    const linkedResume =
      activeSetup?.resumeAnalysis || loadResumeAnalysisSession()

    const res = await generatePersonalizedQuestionsRequest({
      role: config.role,
      experience: config.experience,
      interviewType: config.interviewType,
      difficulty: config.difficulty,
      questionCount: Math.min(config.questionCount || 5, 10),
      language: config.language || 'English',
      personality: config.personality || 'Professional Recruiter',
      jobDescription: config.jobDescription || '',
      analysisId: activeSetup?.resumeAnalysisId || linkedResume?.analysisId,
      resumeAnalysis: linkedResume
        ? { extractedFacts: linkedResume.extractedFacts }
        : null,
    })

    setGeneratingAiQuestions(false)

    if (!res.ok) {
      setQuestionsNotice(
        res.error?.message ||
          'Personalized AI question generation unavailable; keeping current questions.'
      )
      return
    }

    if (Array.isArray(res.data?.questions) && res.data.questions.length > 0) {
      SpeechService.stop()
      setQuestions(res.data.questions)
      setAiQuestionMeta(res.data)
      setQuestionIndex(0)
      if (res.data.fallbackLanguageNotice) {
        setQuestionsNotice(res.data.fallbackLanguageNotice)
      }
    }
  }

  async function handleRequestFollowUp() {
    if (!currentQuestion || !currentSubmittedRecord || followUpState.loading) return
    setFollowUpState({ loading: true, data: null, error: null, dismissed: false })

    const remainingMinutes = Math.max(
      0,
      (config.duration || 20) - elapsedSeconds / 60
    )

    const res = await requestAdaptiveFollowUp(interviewId, {
      questionPrompt: currentQuestion.prompt,
      answerText: currentSubmittedRecord.answerText,
      previousQuestions: questions.map((q) => q.prompt),
      currentQuestionNumber: questionIndex + 1,
      totalQuestions: config.questionCount || questions.length,
      remainingMinutes,
      role: config.role,
      experience: config.experience,
      category: currentQuestion.category || config.interviewType,
      difficulty: currentQuestion.difficulty || config.difficulty,
      language: config.language,
      personality: config.personality,
    })

    if (!res.ok) {
      setFollowUpState({
        loading: false,
        data: null,
        error: res.error?.message || 'Adaptive follow-up unavailable.',
        dismissed: false,
      })
      return
    }

    setFollowUpState({
      loading: false,
      data: res.data,
      error: null,
      dismissed: false,
    })
  }

  function handleAcceptFollowUp() {
    const fq = followUpState.data?.followUpQuestion
    if (!fq) return
    const nextItem = {
      id: fq.id,
      number: questionIndex + 2,
      prompt: fq.prompt,
      category: fq.category || config.interviewType,
      difficulty: config.difficulty,
      hint: followUpState.data.reason,
      isDemo: false,
      isAiGenerated: true,
      isFollowUp: true,
    }

    setQuestions((prev) => {
      const updated = [
        ...prev.slice(0, questionIndex + 1),
        nextItem,
        ...prev.slice(questionIndex + 1),
      ]
      return updated.slice(0, Math.max(prev.length, config.questionCount || 5))
    })
    setFollowUpState({ loading: false, data: null, error: null, dismissed: false })
    setQuestionIndex((prev) => prev + 1)
  }

  async function handleRequestExit(targetPath) {
    if (hasUnsavedDraft) {
      setExitWarningTarget(targetPath)
      return
    }
    await stopRecordingResources()
    SpeechService.stop()
    navigate(targetPath)
  }

  async function handleConfirmExit() {
    const target = exitWarningTarget || '/'
    setExitWarningTarget(null)
    await stopRecordingResources()
    SpeechService.stop()
    navigate(target)
  }

  if (!config) {
    return (
      <GlassCard className="p-6 sm:p-8">
        <EmptyState
          icon={SlidersHorizontal}
          title="No validated interview configuration found"
          description="Configure your target role, experience level, and preferences first, or launch a demo preview session of the voice interview room."
          action={
            <PrimaryButton to="/interview/setup">
              Configure Interview
            </PrimaryButton>
          }
          secondaryAction={
            <SecondaryButton onClick={() => setUseDemoFallback(true)}>
              Launch Demo Preview
            </SecondaryButton>
          }
        />
      </GlassCard>
    )
  }

  if (showCompletion) {
    const combinedTranscript = (progress?.answers || [])
      .filter((a) => a.inputMethod === 'voice' || a.inputMethod === 'mixed')
      .map((a) => a.answerText)
      .join(' ')
    const totalRecordedSec = (progress?.answers || []).reduce(
      (sum, a) => sum + (a.recordingDurationSeconds || 0),
      0
    )
    const speakingMetrics = computeSpeakingMetrics(
      combinedTranscript,
      totalRecordedSec || voicePauseTotals.speakingDurationSeconds
    )

    return (
      <InterviewCompletionCard
        interviewId={interviewId}
        config={config}
        progress={progress}
        elapsedSeconds={elapsedSeconds}
        voiceCoachSummary={{
          hasVoiceData: totalRecordedSec > 0 || voicePauseTotals.speakingDurationSeconds > 0,
          transcript: combinedTranscript,
          totalRecordedSeconds: totalRecordedSec,
          metrics: speakingMetrics,
          pauses: voicePauseTotals,
        }}
        evaluationsByQuestionId={evaluationsByQuestionId}
        evaluatingQuestionId={evaluatingQuestionId}
        evaluationErrorsByQuestionId={evaluationErrorsByQuestionId}
        onEvaluateAnswer={handleEvaluateAnswer}
        onReviewQuestions={() => setShowCompletion(false)}
      />
    )
  }

  const micStatusLabel = isRecording
    ? 'Recording Audio'
    : micPermissionDenied
      ? 'Mic Denied'
      : 'Mic Standby'

  return (
    <div className="space-y-6">
      {/* Unsaved Answer Exit Warning Modal */}
      {exitWarningTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Unsaved interview answers warning"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <GlassCard className="w-full max-w-md border-[#F59E0B]/40 p-6">
            <h3 className="text-base font-bold text-[#F4F6FF]">
              Leave with unsubmitted answer?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#9BA7C0]">
              You have unsubmitted answer text in this interview room. Leaving
              now will discard unsubmitted drafts.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <SecondaryButton onClick={() => setExitWarningTarget(null)}>
                Stay in Room
              </SecondaryButton>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
              >
                Leave Without Saving
              </button>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Top Session Header + Progress */}
      <GlassCard className="p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                variant={
                  activeSetup.configurationId === 'demo_preview_session'
                    ? 'warning'
                    : 'active'
                }
                label={
                  activeSetup.configurationId === 'demo_preview_session'
                    ? 'Temporary Demo Session'
                    : 'Temporary Session'
                }
              />
              <StatusBadge
                variant={aiQuestionMeta ? 'isolated' : 'warning'}
                label={
                  aiQuestionMeta
                    ? `AI-Personalized · ${aiQuestionMeta.provider}`
                    : 'Demo Question Bank'
                }
              />
              <StatusBadge variant="active" label={config.personality} />
              <StatusBadge variant="planned" label={config.language} />
            </div>
            <h2 className="mt-2 truncate text-lg font-bold tracking-tight text-[#F4F6FF] sm:text-xl">
              {config.role} · {config.interviewType} Interview
            </h2>
            <p className="mt-0.5 text-xs text-[#9BA7C0]">
              {config.experience} · {config.difficulty} · {config.language} ·{' '}
              {config.personality} Interviewer
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2.5 rounded-xl border border-[#F4F6FF]/10 bg-[#10182B] px-3.5 py-2">
              <Clock className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
              <div className="text-left">
                <span className="block font-mono text-sm font-semibold tabular-nums text-[#F4F6FF]">
                  {formatTimer(elapsedSeconds)}
                </span>
                <span className="block text-[10px] text-[#9BA7C0]">
                  Target {config.duration}m
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTimerRunning((prev) => !prev)}
                aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
                className="ml-1 rounded-lg border border-[#F4F6FF]/10 bg-[#151D32] p-1.5 text-[#9BA7C0] transition hover:text-[#F4F6FF]"
              >
                {timerRunning ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {completedCount > 0 && (
              <PrimaryButton onClick={() => setFinishConfirmOpen(true)}>
                <Flag className="h-4 w-4" aria-hidden="true" />
                <span>Finish Interview</span>
              </PrimaryButton>
            )}

            <SecondaryButton
              onClick={() => setCopilotOpen((prev) => !prev)}
            >
              <Bot className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
              <span>{copilotOpen ? 'Hide Copilot' : 'AI Practice Copilot'}</span>
            </SecondaryButton>

            <SecondaryButton
              onClick={handleGeneratePersonalizedQuestions}
              disabled={generatingAiQuestions}
            >
              <Sparkles className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
              <span>
                {generatingAiQuestions
                  ? 'Generating...'
                  : 'AI Personalized Questions'}
              </span>
            </SecondaryButton>

            <SecondaryButton
              onClick={() => handleRequestExit('/interview/setup')}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Edit Setup</span>
            </SecondaryButton>
          </div>
        </div>

        {/* Progress Bar & Question Steps */}
        <div className="mt-5 border-t border-[#F4F6FF]/8 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#F4F6FF]">
              Question {questions.length > 0 ? questionIndex + 1 : 0} of{' '}
              {totalQuestionsCount}
            </span>
            <div className="flex items-center gap-3 text-[#9BA7C0]">
              <span>
                Completed:{' '}
                <strong className="text-[#22C5F4]">{completedCount}</strong>
              </span>
              <span>
                Remaining:{' '}
                <strong className="text-[#F4F6FF]">{remainingCount}</strong>
              </span>
              <span className="font-mono text-[#32C5F4]">
                {progressPercent}%
              </span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Interview completion progress"
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#10182B]"
          >
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full rounded-full bg-gradient-to-r from-[#8157F5] to-[#32C5F4] transition-all duration-300"
            />
          </div>

          {questions.length > 0 && (
            <div
              className="mt-3 flex flex-wrap gap-1.5"
              role="navigation"
              aria-label="Question selector"
            >
              {questions.map((q, idx) => {
                const isActive = idx === questionIndex
                const isDone = Boolean(submittedByQuestionId[q.id])
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleNavigateQuestion(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`inline-flex h-8 min-w-[36px] items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                      isActive
                        ? 'border-[#32C5F4] bg-[#32C5F4]/18 text-[#F4F6FF]'
                        : isDone
                          ? 'border-[#22C55E]/40 bg-[#22C55E]/14 text-[#22C55E]'
                          : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
                    }`}
                  >
                    {isDone && (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>Q{idx + 1}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </GlassCard>

      {questionsNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-2.5 text-xs text-[#F59E0B]">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{questionsNotice}</span>
        </div>
      )}

      {!questionsLoaded ? (
        <LoadingSkeleton variant="chart" />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Avatar Stage & Controls */}
          <div className="space-y-6 lg:col-span-5">
            <GlassCard className="flex flex-col items-center gap-5 p-6">
              <AvatarStateIndicator state={avatarState} />
              <AIInterviewerAvatar
                state={avatarState}
                audioLevel={audioLevel}
              />
              <AudioVisualizer
                state={avatarState}
                bars={audioBars}
                muted={muted}
              />
            </GlassCard>

            <GlassCard className="p-5 sm:p-6">
              {audioAlert && (
                <div
                  role="alert"
                  className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-3.5 py-2.5 text-xs text-[#F4F6FF]"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                      aria-hidden="true"
                    />
                    <span>{audioAlert}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioAlert(null)}
                    aria-label="Dismiss audio alert"
                    className="rounded p-0.5 text-[#9BA7C0] hover:text-[#F4F6FF]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <InterviewerControls
                avatarState={avatarState}
                isRecording={isRecording}
                recordingSeconds={currentRecordingSeconds}
                micStatusLabel={micStatusLabel}
                micPermissionDenied={micPermissionDenied}
                speechSupported={speechSupported}
                speechPaused={speechPaused}
                recognitionSupported={recognitionSupported}
                muted={muted}
                voices={voices}
                selectedVoiceUri={selectedVoiceUri}
                onSelectVoice={setSelectedVoiceUri}
                onStartRecording={handleStartRecording}
                onStopRecording={handleStopRecording}
                onPlayQuestion={handleSpeakQuestion}
                onPauseSpeech={handlePauseSpeech}
                onResumeSpeech={handleResumeSpeech}
                onReplayQuestion={handleSpeakQuestion}
                onToggleMute={handleToggleMute}
              />
            </GlassCard>
          </div>

          {/* Right Column: Active Question + Answer Workspace */}
          <div className="space-y-6 lg:col-span-7">
            <GlassCard className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    variant={currentQuestion?.isAiGenerated ? 'isolated' : 'warning'}
                    label={
                      currentQuestion?.isFollowUp
                        ? 'Adaptive Follow-Up (AI)'
                        : currentQuestion?.isAiGenerated
                          ? 'AI-Personalized Question'
                          : 'Sample Demo Question (Not AI-Generated)'
                    }
                  />
                  {currentQuestion?.relatedResumeItem && (
                    <span className="rounded-full border border-[#32C5F4]/30 bg-[#32C5F4]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#32C5F4]">
                      Resume: {currentQuestion.relatedResumeItem}
                    </span>
                  )}
                </div>
                {currentQuestion && (
                  <span className="font-mono text-xs text-[#32C5F4]">
                    {currentQuestion.category} · {currentQuestion.difficulty}
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                {currentQuestion && (
                  <motion.div
                    key={currentQuestion.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="mt-4"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9BA7C0]">
                      Question {questionIndex + 1} of {questions.length}
                    </p>
                    <blockquote className="mt-2 text-base leading-relaxed font-semibold text-[#F4F6FF] sm:text-lg">
                      “{currentQuestion.prompt}”
                    </blockquote>
                    {currentQuestion.hint && (
                      <p className="mt-3 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/80 px-3.5 py-2.5 text-xs text-[#9BA7C0]">
                        <strong className="text-[#32C5F4]">Prep Focus:</strong>{' '}
                        {currentQuestion.hint}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F6FF]/8 pt-4">
                <SecondaryButton
                  onClick={() => handleNavigateQuestion(questionIndex - 1)}
                  disabled={questionIndex === 0}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous Question</span>
                </SecondaryButton>

                <SecondaryButton
                  onClick={() => handleNavigateQuestion(questionIndex + 1)}
                  disabled={questionIndex >= questions.length - 1}
                >
                  <span>Next Question</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </SecondaryButton>
              </div>
            </GlassCard>

            <AnswerWorkspace
              answerText={currentAnswerText}
              interimTranscript={interimTranscript}
              isRecording={isRecording}
              recordingSeconds={currentRecordingSeconds}
              inputMethod={currentInputMethod}
              recognitionSupported={recognitionSupported}
              submittedRecord={currentSubmittedRecord}
              isSubmitting={isSubmitting}
              submitError={submitError}
              onChangeAnswer={handleAnswerChange}
              onClearAnswer={handleClearAnswer}
              onSubmitAnswer={handleSubmitAnswer}
              onEvaluateAnswer={() => handleEvaluateAnswer(currentSubmittedRecord)}
              isEvaluating={
                Boolean(activeQuestionId) &&
                evaluatingQuestionId === activeQuestionId
              }
              hasEvaluation={Boolean(
                activeQuestionId && evaluationsByQuestionId[activeQuestionId]
              )}
            />

            {/* Adaptive Follow-Up Control & Card */}
            {currentSubmittedRecord && !followUpState.dismissed && (
              <GlassCard className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
                      <Sparkles className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                      <span>Adaptive Follow-Up Question</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#9BA7C0]">
                      Analyze your submitted answer for a tailored clarification
                      or deeper probe.
                    </p>
                  </div>

                  {!followUpState.data && (
                    <div className="flex items-center gap-2">
                      <SecondaryButton
                        onClick={() =>
                          setFollowUpState((prev) => ({
                            ...prev,
                            dismissed: true,
                          }))
                        }
                      >
                        Skip Follow-Up
                      </SecondaryButton>
                      <PrimaryButton
                        onClick={handleRequestFollowUp}
                        disabled={followUpState.loading}
                      >
                        {followUpState.loading
                          ? 'Analyzing Answer...'
                          : 'Check Adaptive Follow-Up'}
                      </PrimaryButton>
                    </div>
                  )}
                </div>

                {followUpState.error && (
                  <p className="mt-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2 text-xs text-[#F59E0B]">
                    {followUpState.error}
                  </p>
                )}

                {followUpState.data && !followUpState.data.shouldAskFollowUp && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] px-3.5 py-2.5 text-xs text-[#9BA7C0]">
                    <span>{followUpState.data.reason}</span>
                    <SecondaryButton
                      onClick={() =>
                        setFollowUpState((prev) => ({
                          ...prev,
                          dismissed: true,
                        }))
                      }
                    >
                      Continue
                    </SecondaryButton>
                  </div>
                )}

                {followUpState.data?.shouldAskFollowUp &&
                  followUpState.data?.followUpQuestion && (
                    <div className="mt-4 space-y-3 rounded-xl border border-[#32C5F4]/35 bg-[#10182B] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge
                          variant="isolated"
                          label={`Difficulty: ${followUpState.data.difficultyAdjustment}`}
                        />
                        <span className="text-[11px] text-[#9BA7C0]">
                          {followUpState.data.reason}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#F4F6FF]">
                        “{followUpState.data.followUpQuestion.prompt}”
                      </p>
                      <div className="flex flex-wrap justify-end gap-2">
                        <SecondaryButton
                          onClick={() =>
                            setFollowUpState((prev) => ({
                              ...prev,
                              dismissed: true,
                            }))
                          }
                        >
                          Skip Follow-Up
                        </SecondaryButton>
                        <PrimaryButton onClick={handleAcceptFollowUp}>
                          Answer Follow-Up
                        </PrimaryButton>
                      </div>
                    </div>
                  )}
              </GlassCard>
            )}

            {activeQuestionId &&
              (evaluatingQuestionId === activeQuestionId ||
                evaluationsByQuestionId[activeQuestionId] ||
                evaluationErrorsByQuestionId[activeQuestionId]) && (
                <EvaluationResultsPanel
                  evaluation={evaluationsByQuestionId[activeQuestionId] || null}
                  isLoading={evaluatingQuestionId === activeQuestionId}
                  error={evaluationErrorsByQuestionId[activeQuestionId] || null}
                  onRetry={() => handleEvaluateAnswer(currentSubmittedRecord)}
                />
              )}

            {copilotOpen && (
              <div className="space-y-4 rounded-2xl border border-[#32C5F4]/30 bg-[#0B1020]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="In-room practice copilot tools">
                    {[
                      { id: 'chat', label: 'Copilot Chat' },
                      { id: 'structure', label: 'Structure Builder' },
                      { id: 'explainer', label: 'Concept Explainer' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={copilotTab === tab.id}
                        onClick={() => setCopilotTab(tab.id)}
                        className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                          copilotTab === tab.id
                            ? 'border-[#32C5F4] bg-[#32C5F4]/18 text-[#F4F6FF]'
                            : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCopilotOpen(false)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#9BA7C0] hover:text-[#F4F6FF]"
                    aria-label="Close AI Practice Copilot"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {copilotTab === 'chat' && (
                  <CopilotChatPanel
                    compact
                    questionContext={
                      currentQuestion
                        ? {
                            questionPrompt: currentQuestion.prompt,
                            category: currentQuestion.category,
                            difficulty: currentQuestion.difficulty,
                            role: config?.role,
                            experience: config?.experience,
                            language: config?.language,
                          }
                        : null
                    }
                  />
                )}

                {copilotTab === 'structure' && (
                  <AnswerStructureBuilder
                    key={`${activeQuestionId || 'default'}_${currentQuestion?.category || 'Technical'}`}
                    questionPrompt={currentQuestion?.prompt || ''}
                    questionCategory={currentQuestion?.category || 'Technical'}
                    role={config?.role || 'Software Engineer'}
                    experience={config?.experience || 'Fresher'}
                    onApplyDraftToAnswer={(draftText) => {
                      const nextVal = currentAnswerText.trim()
                        ? `${currentAnswerText.trim()}\n\n${draftText}`
                        : draftText
                      handleAnswerChange(nextVal)
                      showToast({
                        title: 'Structure outline added',
                        description: 'Your drafted notes were inserted into the answer editor.',
                        variant: 'success',
                      })
                    }}
                  />
                )}

                {copilotTab === 'explainer' && (
                  <TechnicalExplainerPanel
                    questionPrompt={currentQuestion?.prompt || ''}
                    role={config?.role || 'Software Engineer'}
                    onAskCopilotFollowUp={() => setCopilotTab('chat')}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={finishConfirmOpen}
        title="Finish Practice Interview?"
        description={`You have submitted ${completedCount} of ${totalQuestionsCount} answer(s). Finish now to review your completion summary and open your final report?`}
        confirmLabel="Finish & View Summary"
        cancelLabel="Keep Practicing"
        onCancel={() => setFinishConfirmOpen(false)}
        onConfirm={() => {
          setFinishConfirmOpen(false)
          setShowCompletion(true)
        }}
      />
    </div>
  )
}
