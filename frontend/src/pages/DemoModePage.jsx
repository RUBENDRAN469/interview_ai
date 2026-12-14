import {
  AlertCircle,
  CheckCircle2,
  Copy,
  FileText,
  LogOut,
  Play,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { AIInterviewerAvatar } from '../components/interviewer/AIInterviewerAvatar'
import { AvatarStateIndicator } from '../components/interviewer/AvatarStateIndicator'
import { GlassCard } from '../components/ui/GlassCard'
import { InfoTooltip } from '../components/ui/InfoTooltip'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useToast } from '../components/ui/toastContext'
import {
  DEMO_CONFIGURATION,
  DEMO_EVALUATION_REPORT,
  DEMO_QUESTIONS,
} from '../features/demo/demoWalkthroughData'
import { SpeechService } from '../services/SpeechService'

const STEPS = [
  { id: 'setup', label: '1. Sample Setup' },
  { id: 'room', label: '2. AI Room Preview' },
  { id: 'evaluation', label: '3. Sample Report' },
  { id: 'architecture', label: '4. Live AI Status' },
]

export function DemoModePage() {
  const { snapshot } = useOutletContext() || {}
  const { showToast } = useToast()

  const [step, setStep] = useState('setup')
  const [avatarState, setAvatarState] = useState('idle')
  const [questionIdx, setQuestionIdx] = useState(0)

  const aiMeta = snapshot?.apiInfo?.data?.data?.ai || {}
  const activeQuestion = DEMO_QUESTIONS[questionIdx] || DEMO_QUESTIONS[0]

  useEffect(() => {
    return () => {
      SpeechService.stop()
    }
  }, [])

  function handleSpeakSample() {
    SpeechService.stop()
    SpeechService.speak(activeQuestion.prompt, {
      language: 'English',
      onStart: () => setAvatarState('speaking'),
      onEnd: () => setAvatarState('idle'),
      onError: () => setAvatarState('idle'),
    })
  }

  async function handleCopySampleAnswer() {
    try {
      await navigator.clipboard.writeText(DEMO_EVALUATION_REPORT.improvedSampleAnswer)
      showToast({
        title: 'Demo sample answer copied',
        description: 'Remember to personalize sample text with your real experience.',
        variant: 'success',
      })
    } catch {
      showToast({
        title: 'Clipboard unavailable',
        description: 'Copy the highlighted text manually.',
        variant: 'warning',
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Persistent Hackathon Demo Banner */}
      <GlassCard className="border-[#F59E0B]/40 bg-gradient-to-r from-[#F59E0B]/12 via-[#151D32] to-[#8157F5]/12 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant="warning" label="DEMO DATA · JUDGE WALKTHROUGH" />
              <StatusBadge variant="isolated" label="Zero Analytics Pollution" />
            </div>
            <h2 className="mt-2.5 text-lg font-bold text-[#F4F6FF] sm:text-xl">
              Hackathon Demo Mode — Guided End-to-End Walkthrough
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#9BA7C0] sm:text-sm">
              Explore the complete InterviewIQ AI coaching flow using clearly labeled sample
              data—even without a live AI API key. Demo scores are strictly illustrative
              and are never saved to backend analytics or interview history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SecondaryButton to="/">
              <LogOut className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>Exit Demo Mode</span>
            </SecondaryButton>
            <PrimaryButton to="/interview/setup">
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Real Interview</span>
            </PrimaryButton>
          </div>
        </div>

        <div
          className="mt-5 flex flex-wrap gap-2 border-t border-[#F4F6FF]/10 pt-4"
          role="tablist"
          aria-label="Demo walkthrough steps"
        >
          {STEPS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={step === item.id}
              onClick={() => setStep(item.id)}
              className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                step === item.id
                  ? 'border-[#32C5F4] bg-[#32C5F4]/18 text-[#F4F6FF]'
                  : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Step 1: Sample Configuration */}
      {step === 'setup' && (
        <GlassCard className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
            <SectionHeader
              title="Sample Interview Configuration"
              subtitle="Illustrates how candidates tailor role, difficulty, personality, and resume context"
              badge={<StatusBadge variant="warning" label="DEMO DATA" />}
            />
            <PrimaryButton onClick={() => setStep('room')}>
              <span>Next: AI Room Preview</span>
            </PrimaryButton>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Target Role', value: DEMO_CONFIGURATION.role },
              { label: 'Experience Level', value: DEMO_CONFIGURATION.experience },
              { label: 'Interview Track', value: DEMO_CONFIGURATION.interviewType },
              { label: 'Difficulty & Duration', value: `${DEMO_CONFIGURATION.difficulty} · ${DEMO_CONFIGURATION.durationMinutes} min` },
              { label: 'Language & Persona', value: `${DEMO_CONFIGURATION.language} · ${DEMO_CONFIGURATION.personality}` },
              { label: 'Sample Resume Skills', value: DEMO_CONFIGURATION.sampleResumeHighlights.join(', ') },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/85 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[#9BA7C0]">
                    {item.label}
                  </span>
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#8157F5]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-sm font-semibold text-[#F4F6FF]">{item.value}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Step 2: Interactive AI Interview Room Preview */}
      {step === 'room' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <GlassCard className="flex flex-col items-center p-6 text-center lg:col-span-5">
            <div className="mb-3 flex w-full items-center justify-between">
              <StatusBadge variant="warning" label="DEMO DATA" />
              <AvatarStateIndicator state={avatarState} />
            </div>

            <AIInterviewerAvatar
              state={avatarState}
              audioLevel={avatarState === 'listening' ? 0.55 : 0}
            />

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {['idle', 'listening', 'thinking', 'speaking'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    SpeechService.stop()
                    setAvatarState(s)
                  }}
                  aria-pressed={avatarState === s}
                  className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-medium capitalize transition ${
                    avatarState === s
                      ? 'border-[#32C5F4] bg-[#32C5F4]/18 text-[#F4F6FF]'
                      : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <SecondaryButton onClick={handleSpeakSample}>
                <Volume2 className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                <span>Play Sample Question Aloud</span>
              </SecondaryButton>
            </div>
          </GlassCard>

          <GlassCard className="p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F6FF]/8 pb-4">
              <div className="flex items-center gap-2">
                <StatusBadge variant="warning" label="DEMO QUESTION" />
                <span className="font-mono text-xs text-[#32C5F4]">
                  {activeQuestion.category} · {activeQuestion.difficulty}
                </span>
              </div>
              <div className="flex gap-1.5">
                {DEMO_QUESTIONS.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQuestionIdx(idx)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                      questionIdx === idx
                        ? 'border-[#8157F5] bg-[#8157F5]/20 text-[#F4F6FF]'
                        : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0]'
                    }`}
                  >
                    Q{q.number}
                  </button>
                ))}
              </div>
            </div>

            <blockquote className="mt-4 text-base font-semibold leading-relaxed text-[#F4F6FF]">
              “{activeQuestion.prompt}”
            </blockquote>

            <div className="mt-5 rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#32C5F4]">
                  DEMO TRANSCRIPT PREVIEW (Simulated Candidate Answer)
                </span>
                <StatusBadge variant="warning" label="DEMO DATA" />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#E2E8F8] sm:text-sm">
                {activeQuestion.sampleTranscript}
              </p>
            </div>

            <div className="mt-5 flex justify-end">
              <PrimaryButton onClick={() => setStep('evaluation')}>
                <span>Next: View Sample Evaluation Report</span>
              </PrimaryButton>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Step 3: Sample Evaluation & Speaking Report */}
      {step === 'evaluation' && (
        <GlassCard className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F6FF]/8 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge variant="warning" label="DEMO DATA · ILLUSTRATIVE EVALUATION" />
                <InfoTooltip
                  label="How overall score is weighted"
                  text={DEMO_EVALUATION_REPORT.formulaNote}
                />
              </div>
              <h3 className="mt-2 text-lg font-bold text-[#F4F6FF]">
                Sample Evaluation Score: {DEMO_EVALUATION_REPORT.overallScore}/100 (
                {DEMO_EVALUATION_REPORT.performanceLabel})
              </h3>
            </div>
            <PrimaryButton onClick={() => setStep('architecture')}>
              <span>Next: Live AI & Security</span>
            </PrimaryButton>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-6">
              {DEMO_EVALUATION_REPORT.criteria.map((c) => (
                <div key={c.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F4F6FF]">
                      {c.label} ({c.weightPercent}%)
                    </span>
                    <span className="font-mono font-bold text-[#32C5F4]">
                      {c.score}/100
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#10182B]">
                    <div
                      style={{ width: `${c.score}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#8157F5] to-[#32C5F4]"
                    />
                  </div>
                </div>
              ))}

              <div className="mt-4 rounded-xl border border-[#F4F6FF]/10 bg-[#10182B] p-4">
                <p className="text-xs font-semibold text-[#32C5F4]">
                  DEMO Speaking Coach Sample Metrics
                </p>
                <p className="mt-1 text-xs text-[#E2E8F8]">
                  Pace: <strong>{DEMO_EVALUATION_REPORT.speakingSample.wpm} WPM</strong> (
                  {DEMO_EVALUATION_REPORT.speakingSample.speedZone}) · Fillers:{' '}
                  <strong>{DEMO_EVALUATION_REPORT.speakingSample.fillerCount}</strong> (
                  {DEMO_EVALUATION_REPORT.speakingSample.fillerPer100Words}/100 words)
                </p>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-[#22C55E]/25 bg-[#22C55E]/8 p-4">
                <p className="text-xs font-semibold text-[#22C5F4]">DEMO Strengths</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#E2E8F8]">
                  {DEMO_EVALUATION_REPORT.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#8157F5]/30 bg-[#10182B] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F4F6FF]">
                    DEMO Improved Sample Answer
                  </p>
                  <button
                    type="button"
                    onClick={handleCopySampleAnswer}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F4F6FF]/12 px-2.5 py-1 text-[11px] text-[#32C5F4] hover:bg-[#1B2540]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9BA7C0]">
                  {DEMO_EVALUATION_REPORT.improvedSampleAnswer}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Step 4: Honest Live AI Disclosure */}
      {step === 'architecture' && (
        <GlassCard className="p-6">
          <SectionHeader
            title="Live AI Provider Availability & Honesty Architecture"
            subtitle="How InterviewIQ AI separates Demo Mode from real backend AI execution"
            badge={
              <StatusBadge
                variant={aiMeta.configured ? 'connected' : 'warning'}
                label={aiMeta.configured ? `Live: ${aiMeta.provider}` : 'Live AI Unconfigured'}
              />
            }
            className="mb-4"
          />

          <div className="space-y-3 text-xs leading-relaxed text-[#E2E8F8] sm:text-sm">
            {aiMeta.configured ? (
              <div className="flex items-start gap-3 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C5F4]" />
                <p>
                  A live AI provider (<strong>{aiMeta.provider}</strong>) is configured on your
                  backend server. Real interviews, Resume Analyzer, Copilot, and Evaluations
                  execute against this server-side provider.
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                <p>
                  <strong>Live AI is currently unavailable on the backend server.</strong> Outside
                  Demo Mode, evaluation and AI copilot endpoints honestly report unavailability (
                  <code>503 AI_NOT_CONFIGURED</code>) instead of pretending demo scores are real AI
                  grading.
                </p>
              </div>
            )}

            <div className="flex items-start gap-3 rounded-xl border border-[#F4F6FF]/10 bg-[#10182B] p-4">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#8157F5]" />
              <p className="text-[#9BA7C0]">
                Voice speed, filler detection, pause analysis, demo question banks, weighted
                score math, and analytics charts work immediately; Demo Mode stays isolated in
                client presentation state and never creates fake user history records.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <SecondaryButton to="/">
              <LogOut className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>Exit Demo Mode</span>
            </SecondaryButton>
            <PrimaryButton to="/interview/setup">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Configure Real Interview</span>
            </PrimaryButton>
          </div>
        </GlassCard>
      )}
    </div>
  )
}
