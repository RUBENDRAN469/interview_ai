import { ArrowLeft, Loader2, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { EvaluationResultsPanel } from '../components/evaluation/EvaluationResultsPanel'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  fetchInterviewEvaluations,
  requestAnswerEvaluation,
} from '../services/evaluationService'

export function EvaluationReportPage() {
  const { interviewId } = useParams()
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const [selectedQuestionId, setSelectedQuestionId] = useState(null)
  const [evaluatingQuestionId, setEvaluatingQuestionId] = useState(null)
  const [evalError, setEvalError] = useState(null)

  const applyReportResult = useCallback((res) => {
    setLoading(false)
    if (!res.ok) {
      setLoadError(res.error)
      return
    }
    setLoadError(null)
    setReport(res.data)
    setSelectedQuestionId((prev) => {
      if (prev) return prev
      return (
        res.data?.evaluations?.[0]?.questionId ||
        res.data?.answers?.[0]?.questionId ||
        null
      )
    })
  }, [])

  const loadReport = useCallback(async () => {
    if (!interviewId) return
    const res = await fetchInterviewEvaluations(interviewId)
    applyReportResult(res)
  }, [interviewId, applyReportResult])

  useEffect(() => {
    if (!interviewId) return undefined
    let cancelled = false
    fetchInterviewEvaluations(interviewId).then((res) => {
      if (!cancelled) {
        applyReportResult(res)
      }
    })
    return () => {
      cancelled = true
    }
  }, [interviewId, applyReportResult])

  async function handleEvaluate(answer) {
    setEvalError(null)
    setSelectedQuestionId(answer.questionId)
    setEvaluatingQuestionId(answer.questionId)

    const res = await requestAnswerEvaluation(interviewId, answer.answerId, {
      role: report?.metadata?.role,
      experience: report?.metadata?.experience,
      category: answer.category || report?.metadata?.interviewType,
      difficulty: report?.metadata?.difficulty,
    })

    setEvaluatingQuestionId(null)
    if (!res.ok) {
      setEvalError(res.error)
      return
    }

    await loadReport()
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton variant="chart" />
        <LoadingSkeleton variant="row" count={2} />
      </div>
    )
  }

  if (loadError || !report) {
    return (
      <GlassCard className="p-6 sm:p-8">
        <EmptyState
          icon={Sparkles}
          title="Evaluation record unavailable"
          description={
            loadError?.message ||
            'No saved answers or evaluations were found for this temporary session identifier.'
          }
          action={
            <PrimaryButton to="/interviews/history">
              Back to Interview History
            </PrimaryButton>
          }
          secondaryAction={
            <SecondaryButton to="/interview/setup">
              Start New Setup
            </SecondaryButton>
          }
        />
      </GlassCard>
    )
  }

  const answers = report.answers || []
  const evaluations = report.evaluations || []
  const selectedEval =
    evaluations.find((e) => e.questionId === selectedQuestionId) || null
  const selectedAnswer =
    answers.find((a) => a.questionId === selectedQuestionId) || null

  return (
    <div className="space-y-6">
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F6FF]/8 pb-5">
          <SectionHeader
            title={`Evaluation Report · ${report.metadata?.role || 'Interview Session'}`}
            subtitle={`${report.metadata?.interviewType || 'Technical'} Track · Evaluated ${report.evaluatedCount} of ${report.totalAnswers} submitted answers`}
            badge={
              <StatusBadge
                variant={report.pendingCount === 0 ? 'success' : 'warning'}
                label={
                  report.averageScore !== null
                    ? `Avg Score: ${report.averageScore}/100`
                    : `${report.pendingCount} Pending`
                }
              />
            }
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <PrimaryButton to={`/interviews/${interviewId}/report`}>
              <span>Final Report & PDF</span>
            </PrimaryButton>
            <SecondaryButton to="/interviews/history">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to History</span>
            </SecondaryButton>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {answers.map((ans) => {
            const evalItem = evaluations.find(
              (e) => e.questionId === ans.questionId
            )
            const isSelected = selectedQuestionId === ans.questionId
            const isEvaluating = evaluatingQuestionId === ans.questionId

            return (
              <div
                key={ans.answerId}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  isSelected
                    ? 'border-[#8157F5]/60 bg-[#1B2540]/70'
                    : 'border-[#F4F6FF]/8 bg-[#10182B]/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#32C5F4]">
                      Question {ans.questionNumber}
                    </span>
                    <StatusBadge
                      variant={evalItem ? 'success' : 'warning'}
                      label={
                        evalItem
                          ? `${evalItem.overallScore.toFixed(1)} · ${evalItem.performanceLabel}`
                          : 'Pending Evaluation'
                      }
                    />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-medium text-[#F4F6FF]">
                    {ans.questionPrompt}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#F4F6FF]/6 pt-3">
                  {evalItem ? (
                    <SecondaryButton
                      onClick={() => {
                        setEvalError(null)
                        setSelectedQuestionId(ans.questionId)
                      }}
                    >
                      <span>View Feedback</span>
                    </SecondaryButton>
                  ) : (
                    <PrimaryButton
                      disabled={isEvaluating}
                      onClick={() => handleEvaluate(ans)}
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
            )
          })}
        </div>
      </GlassCard>

      {(evaluatingQuestionId || selectedEval || evalError) && (
        <EvaluationResultsPanel
          evaluation={selectedEval}
          isLoading={Boolean(evaluatingQuestionId)}
          error={evalError}
          onRetry={
            selectedAnswer ? () => handleEvaluate(selectedAnswer) : undefined
          }
        />
      )}
    </div>
  )
}
