import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { EvaluationResultsPanel } from '../evaluation/EvaluationResultsPanel'
import { FillerWordAnalyticsCard } from '../voiceCoach/FillerWordAnalyticsCard'
import { PauseTimelineCard } from '../voiceCoach/PauseTimelineCard'
import { SpeakingSpeedGauge } from '../voiceCoach/SpeakingSpeedGauge'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

export function InterviewCompletionCard({
  interviewId,
  config,
  progress,
  elapsedSeconds,
  voiceCoachSummary = null,
  evaluationsByQuestionId = {},
  evaluatingQuestionId = null,
  evaluationErrorsByQuestionId = {},
  onEvaluateAnswer,
  onReviewQuestions,
}) {
  const answers = progress?.answers || []
  const totalWords = answers.reduce((sum, a) => sum + (a.wordCount || 0), 0)
  const [selectedQuestionId, setSelectedQuestionId] = useState(
    answers[0]?.questionId || null
  )

  const evaluatedScores = answers
    .map((a) => evaluationsByQuestionId[a.questionId]?.overallScore)
    .filter((s) => typeof s === 'number')

  const avgScore =
    evaluatedScores.length > 0
      ? (
          evaluatedScores.reduce((acc, s) => acc + s, 0) /
          evaluatedScores.length
        ).toFixed(1)
      : null

  const activeEvaluation = selectedQuestionId
    ? evaluationsByQuestionId[selectedQuestionId] || null
    : null
  const activeError = selectedQuestionId
    ? evaluationErrorsByQuestionId[selectedQuestionId] || null
    : null
  const isEvaluatingSelected =
    Boolean(selectedQuestionId) && evaluatingQuestionId === selectedQuestionId

  return (
    <div className="space-y-6">
      <GlassCard className="p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22C55E]/35 bg-[#22C55E]/15 text-[#22C55E]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>

          <div className="mt-4">
            <StatusBadge variant="success" label="Session Completed" />
          </div>

          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#F4F6FF] sm:text-3xl">
            Interview Responses Submitted
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#9BA7C0]">
            You completed {progress?.completedCount || answers.length} of{' '}
            {progress?.totalQuestions || answers.length} questions for{' '}
            <strong className="text-[#F4F6FF]">{config.role}</strong> (
            {config.interviewType} Track). Run AI evaluation on each response
            below to view detailed scores and personalized feedback.
          </p>

          {/* Summary Metrics */}
          <div className="mt-6 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#9BA7C0]">
                Questions Answered
              </p>
              <p className="mt-1 text-xl font-bold text-[#F4F6FF]">
                {progress?.completedCount || answers.length} /{' '}
                {progress?.totalQuestions || answers.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wider text-[#9BA7C0]">
                <FileText className="h-3.5 w-3.5 text-[#8157F5]" aria-hidden="true" />
                Total Words
              </p>
              <p className="mt-1 text-xl font-bold text-[#32C5F4]">
                {totalWords}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="flex items-center justify-center gap-1 text-[11px] uppercase tracking-wider text-[#9BA7C0]">
                <Clock className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
                Session Time
              </p>
              <p className="mt-1 text-xl font-bold text-[#F4F6FF]">
                {formatDuration(elapsedSeconds)}
              </p>
            </div>
            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#9BA7C0]">
                Evaluated Avg
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-[#22C55E]">
                {avgScore ? `${avgScore}` : '—'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <SecondaryButton onClick={onReviewQuestions}>
              <RotateCcw className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
              <span>Review Questions</span>
            </SecondaryButton>
            <PrimaryButton to={`/interviews/${interviewId}/report`}>
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>View Final Report & PDF</span>
            </PrimaryButton>
            <SecondaryButton to={`/interviews/${interviewId}/evaluations`}>
              <ExternalLink className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
              <span>Evaluations</span>
            </SecondaryButton>
            <SecondaryButton to="/voice-coach">
              <Sparkles className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
              <span>Speaking Coach</span>
            </SecondaryButton>
            <SecondaryButton to="/interview/setup">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>New Configuration</span>
            </SecondaryButton>
          </div>
        </div>
      </GlassCard>

      {/* Submitted Answers + Per-Answer Evaluation Controls */}
      {answers.length > 0 && (
        <GlassCard className="p-6">
          <SectionHeader
            title="Submitted Answers & AI Evaluations"
            subtitle="Select a submitted response to evaluate with AI or inspect saved feedback"
            className="mb-4"
          />

          <div className="space-y-3">
            {answers.map((item) => {
              const evalRecord = evaluationsByQuestionId[item.questionId]
              const isEvaluating = evaluatingQuestionId === item.questionId
              const isSelected = selectedQuestionId === item.questionId

              return (
                <div
                  key={item.questionId}
                  className={`rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-[#8157F5]/60 bg-[#1B2540]/60'
                      : 'border-[#F4F6FF]/8 bg-[#10182B]/80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#32C5F4]">
                        Question {item.questionNumber}
                      </span>
                      <StatusBadge
                        variant={evalRecord ? 'success' : 'warning'}
                        label={
                          evalRecord
                            ? `Evaluated · ${evalRecord.overallScore.toFixed(1)}/100`
                            : 'Pending Evaluation'
                        }
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#9BA7C0]">
                        {item.wordCount} words · {item.inputMethod}
                      </span>
                      {evalRecord ? (
                        <SecondaryButton
                          onClick={() => setSelectedQuestionId(item.questionId)}
                        >
                          <span>View Feedback</span>
                        </SecondaryButton>
                      ) : (
                        <PrimaryButton
                          disabled={isEvaluating}
                          onClick={() => {
                            setSelectedQuestionId(item.questionId)
                            onEvaluateAnswer?.(item)
                          }}
                        >
                          {isEvaluating ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              <span>Evaluating...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Evaluate with AI</span>
                            </>
                          )}
                        </PrimaryButton>
                      )}
                    </div>
                  </div>

                  <p className="mt-2 text-sm font-medium text-[#F4F6FF]">
                    {item.questionPrompt}
                  </p>
                  <p className="mt-2 rounded-xl border border-[#F4F6FF]/6 bg-[#0B1020] p-3 text-xs leading-relaxed text-[#9BA7C0]">
                    {item.answerText}
                  </p>
                </div>
              )
            })}
          </div>
        </GlassCard>
      )}

      {(isEvaluatingSelected || activeEvaluation || activeError) && (
        <EvaluationResultsPanel
          evaluation={activeEvaluation}
          isLoading={isEvaluatingSelected}
          error={activeError}
          onRetry={() => {
            const target = answers.find(
              (a) => a.questionId === selectedQuestionId
            )
            if (target) onEvaluateAnswer?.(target)
          }}
        />
      )}

      {/* Post-Interview Speaking Coach Summary */}
      {voiceCoachSummary && (
        <GlassCard className="p-6">
          <SectionHeader
            title="Interview Speaking Coach Summary"
            subtitle="Verbal pacing, filler word frequency, and pause intervals from your recorded voice answers"
            badge={
              <StatusBadge
                variant={voiceCoachSummary.hasVoiceData ? 'isolated' : 'planned'}
                label={
                  voiceCoachSummary.hasVoiceData
                    ? `${voiceCoachSummary.metrics.wpm} WPM`
                    : 'No Voice Captured'
                }
              />
            }
            action={
              <SecondaryButton to="/voice-coach">
                <Sparkles className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
                <span>Open Speaking Coach Studio</span>
              </SecondaryButton>
            }
            className="mb-4"
          />

          {!voiceCoachSummary.hasVoiceData ? (
            <p className="text-xs text-[#9BA7C0]">
              No microphone recordings were captured in this interview session
              (answers were submitted via text). Use Start Recording during an
              interview or visit the Speaking Coach studio to analyze your voice
              pacing and filler words.
            </p>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <SpeakingSpeedGauge
                  wpm={voiceCoachSummary.metrics.wpm}
                  wpmVariation={voiceCoachSummary.metrics.wpmVariation}
                  totalWords={voiceCoachSummary.metrics.totalWords}
                  speakingDurationSeconds={
                    voiceCoachSummary.pauses.speakingDurationSeconds ||
                    voiceCoachSummary.totalRecordedSeconds
                  }
                />
                <FillerWordAnalyticsCard
                  transcript={voiceCoachSummary.transcript}
                  totalWords={voiceCoachSummary.metrics.totalWords}
                  totalFillerCount={voiceCoachSummary.metrics.totalFillerCount}
                  fillerFrequencyPer100Words={
                    voiceCoachSummary.metrics.fillerFrequencyPer100Words
                  }
                  fillerBreakdown={voiceCoachSummary.metrics.fillerBreakdown}
                />
              </div>

              <PauseTimelineCard
                totalDurationSeconds={
                  voiceCoachSummary.totalRecordedSeconds ||
                  voiceCoachSummary.pauses.speakingDurationSeconds +
                    voiceCoachSummary.pauses.silenceDurationSeconds
                }
                speakingDurationSeconds={
                  voiceCoachSummary.pauses.speakingDurationSeconds
                }
                silenceDurationSeconds={
                  voiceCoachSummary.pauses.silenceDurationSeconds
                }
                significantPauses={voiceCoachSummary.pauses.significantPauses}
                longPauses={voiceCoachSummary.pauses.longPauses}
                averagePauseDurationSeconds={
                  voiceCoachSummary.pauses.averagePauseDurationSeconds
                }
                pauseTimeline={voiceCoachSummary.pauses.pauseTimeline}
              />
            </div>
          )}
        </GlassCard>
      )}
    </div>
  )
}
