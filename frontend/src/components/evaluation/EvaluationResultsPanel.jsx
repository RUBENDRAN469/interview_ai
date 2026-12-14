import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Lightbulb,
  ListChecks,
  Sparkles,
  Target,
} from 'lucide-react'
import { useState } from 'react'
import { GlassCard } from '../ui/GlassCard'
import { LoadingSkeleton } from '../ui/LoadingSkeleton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'
import { StarAnalysisCard } from './StarAnalysisCard'

function getScoreTone(score) {
  if (score >= 85) {
    return {
      stroke: '#22C55E',
      badge: 'success',
      bar: 'from-[#22C55E] to-[#32C5F4]',
    }
  }
  if (score >= 70) {
    return {
      stroke: '#32C5F4',
      badge: 'isolated',
      bar: 'from-[#8157F5] to-[#32C5F4]',
    }
  }
  if (score >= 50) {
    return {
      stroke: '#F59E0B',
      badge: 'warning',
      bar: 'from-[#F59E0B] to-[#8157F5]',
    }
  }
  return {
    stroke: '#EF4444',
    badge: 'danger',
    bar: 'from-[#EF4444] to-[#F59E0B]',
  }
}

export function EvaluationResultsPanel({
  evaluation,
  isLoading = false,
  error = null,
  onRetry,
}) {
  const [copied, setCopied] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton variant="chart" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <LoadingSkeleton variant="card" count={2} />
        </div>
      </div>
    )
  }

  if (error) {
    const isUnconfigured = error.code === 'AI_NOT_CONFIGURED'
    return (
      <GlassCard
        className={`p-6 ${
          isUnconfigured ? 'border-[#F59E0B]/35' : 'border-[#EF4444]/35'
        }`}
      >
        <div className="flex items-start gap-3">
          {isUnconfigured ? (
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
                {isUnconfigured
                  ? 'AI Evaluation Unavailable (No Provider Key Configured)'
                  : 'AI Evaluation Failed'}
              </h3>
              <StatusBadge
                variant={isUnconfigured ? 'warning' : 'danger'}
                label={error.code || 'ERROR'}
              />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0] sm:text-sm">
              {error.message}
            </p>
            {isUnconfigured && (
              <p className="mt-2 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] px-3.5 py-2.5 text-xs text-[#9BA7C0]">
                InterviewIQ AI never fabricates evaluation scores when no AI
                provider is configured on the server. Configure a supported
                provider in your backend server environment to enable real
                evaluations.
              </p>
            )}
            {onRetry && !isUnconfigured && (
              <div className="mt-4">
                <SecondaryButton onClick={onRetry}>Retry Evaluation</SecondaryButton>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    )
  }

  if (!evaluation) return null

  const tone = getScoreTone(evaluation.overallScore)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const dashOffset =
    circumference - (Math.min(100, Math.max(0, evaluation.overallScore)) / 100) * circumference

  const criteriaList = [
    {
      key: 'relevance',
      label: 'Relevance',
      weight: '25%',
      score: evaluation.criteriaScores?.relevance ?? 0,
    },
    {
      key: 'clarity',
      label: 'Clarity',
      weight: '20%',
      score: evaluation.criteriaScores?.clarity ?? 0,
    },
    {
      key: 'depth',
      label: 'Depth',
      weight: '20%',
      score: evaluation.criteriaScores?.depth ?? 0,
    },
    {
      key: 'structure',
      label: 'Structure',
      weight: '15%',
      score: evaluation.criteriaScores?.structure ?? 0,
    },
    {
      key: 'technicalAccuracy',
      label: evaluation.technicalAccuracyLabel || 'Technical Accuracy',
      weight: '20%',
      score: evaluation.criteriaScores?.technicalAccuracy ?? 0,
    },
  ]

  async function handleCopySample() {
    if (!evaluation.improvedSampleAnswer) return
    try {
      await navigator.clipboard.writeText(evaluation.improvedSampleAnswer)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Score Ring + 5 Criterion Bars */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
          <SectionHeader
            title={`AI Evaluation · Question ${evaluation.questionNumber}`}
            subtitle={`${evaluation.role} · ${evaluation.category} Track`}
            badge={
              <StatusBadge
                variant={tone.badge}
                label={evaluation.performanceLabel}
              />
            }
          />
          <StatusBadge
            variant="isolated"
            label={`AI Feedback · ${evaluation.provider || 'configured'}`}
          />
        </div>

        <div className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Animated Overall Score Ring */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-6 text-center lg:col-span-4">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg
                className="h-36 w-36 -rotate-90"
                viewBox="0 0 128 128"
                aria-label={`Overall weighted score ${evaluation.overallScore} out of 100`}
              >
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="rgba(244,246,255,0.08)"
                  strokeWidth="10"
                />
                <motion.circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={tone.stroke}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={
                    shouldReduceMotion
                      ? { strokeDashoffset: dashOffset }
                      : { strokeDashoffset: circumference }
                  }
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-mono text-3xl font-bold text-[#F4F6FF]">
                  {evaluation.overallScore.toFixed(1)}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#9BA7C0]">
                  / 100
                </span>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold text-[#F4F6FF]">
              {evaluation.performanceLabel}
            </p>
            <p className="mt-1 text-[11px] text-[#9BA7C0]">
              Weighted score computed server-side
            </p>
          </div>

          {/* 5 Criterion Score Bars */}
          <div className="space-y-3.5 lg:col-span-8">
            {criteriaList.map((item, idx) => (
              <div key={item.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F4F6FF]">
                    {item.label}{' '}
                    <span className="font-mono text-[11px] text-[#9BA7C0]">
                      ({item.weight})
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-[#32C5F4]">
                    {item.score} / 100
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#10182B]">
                  <motion.div
                    initial={
                      shouldReduceMotion
                        ? { width: `${item.score}%` }
                        : { width: 0 }
                    }
                    animate={{ width: `${item.score}%` }}
                    transition={{
                      duration: 0.65,
                      delay: 0.08 * idx,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`h-full rounded-full bg-gradient-to-r ${tone.bar}`}
                  />
                </div>
              </div>
            ))}

            {evaluation.criteriaAdaptationNote && (
              <p className="mt-2 flex items-start gap-2 rounded-xl border border-[#32C5F4]/25 bg-[#32C5F4]/8 px-3 py-2 text-[11px] text-[#9BA7C0]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#32C5F4]" aria-hidden="true" />
                <span>{evaluation.criteriaAdaptationNote}</span>
              </p>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Strengths, Improvement Areas, Missing Key Points */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <GlassCard className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#22C55E]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Strengths</span>
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#9BA7C0]">
            {(evaluation.strengths || []).length > 0 ? (
              evaluation.strengths.map((point, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-[#F4F6FF]/6 bg-[#10182B]/75 px-3 py-2 text-[#F4F6FF]"
                >
                  {point}
                </li>
              ))
            ) : (
              <li>No specific strengths identified for this draft.</li>
            )}
          </ul>
        </GlassCard>

        <GlassCard className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
            <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Improvement Areas</span>
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#9BA7C0]">
            {(evaluation.improvementAreas || []).length > 0 ? (
              evaluation.improvementAreas.map((point, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-[#F4F6FF]/6 bg-[#10182B]/75 px-3 py-2 text-[#F4F6FF]"
                >
                  {point}
                </li>
              ))
            ) : (
              <li>No major improvement areas flagged.</li>
            )}
          </ul>
        </GlassCard>

        <GlassCard className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#32C5F4]">
            <ListChecks className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Missing Key Points</span>
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#9BA7C0]">
            {(evaluation.missingKeyPoints || []).length > 0 ? (
              evaluation.missingKeyPoints.map((point, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-[#F4F6FF]/6 bg-[#10182B]/75 px-3 py-2 text-[#F4F6FF]"
                >
                  {point}
                </li>
              ))
            ) : (
              <li>No major missing concepts detected.</li>
            )}
          </ul>
        </GlassCard>
      </div>

      {/* STAR Analysis when applicable (Behavioural only) */}
      {evaluation.starAnalysis && (
        <StarAnalysisCard starAnalysis={evaluation.starAnalysis} />
      )}

      {/* AI Explanation & Practical Tip */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="p-5 sm:p-6 lg:col-span-7">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
            <Bot className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
            <span>AI Score Explanation</span>
          </h3>
          <p className="mt-2.5 text-xs leading-relaxed text-[#9BA7C0] sm:text-sm">
            {evaluation.explanation}
          </p>
          <p className="mt-3 text-[11px] text-[#9BA7C0]/80">
            Note: AI feedback is advisory guidance generated from your submitted
            text and should be verified against your real technical context.
          </p>
        </GlassCard>

        <GlassCard className="border-[#8157F5]/30 bg-gradient-to-br from-[#8157F5]/14 to-[#151D32] p-5 sm:p-6 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#D6C7FF]">
            <Lightbulb className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <span>Practical Improvement Tip</span>
          </h3>
          <p className="mt-2.5 text-xs leading-relaxed text-[#F4F6FF] sm:text-sm">
            {evaluation.practicalTip}
          </p>
        </GlassCard>
      </div>

      {/* Improved Sample Answer with Copy */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF] sm:text-base">
              <Sparkles className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
              <span>Stronger Sample Answer (Example to Personalize)</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#9BA7C0]">
              {evaluation.sampleAnswerDisclaimer ||
                'Reference example generated by AI — adapt with your authentic experience.'}
            </p>
          </div>

          <SecondaryButton onClick={handleCopySample} ariaLabel="Copy sample answer">
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                <span>Copy Sample</span>
              </>
            )}
          </SecondaryButton>
        </div>

        <div className="mt-4 rounded-2xl border border-[#F4F6FF]/8 bg-[#0B1020] p-4 text-xs leading-relaxed whitespace-pre-line text-[#F4F6FF] sm:text-sm">
          {evaluation.improvedSampleAnswer}
        </div>
      </GlassCard>
    </div>
  )
}
