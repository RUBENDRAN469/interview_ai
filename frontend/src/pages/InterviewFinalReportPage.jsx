import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Lock,
  Mic,
  Printer,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { ImprovementPlanCard } from '../components/analytics/ImprovementPlanCard'
import { EvaluationResultsPanel } from '../components/evaluation/EvaluationResultsPanel'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { InfoTooltip } from '../components/ui/InfoTooltip'
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useToast } from '../components/ui/toastContext'
import {
  downloadInterviewReportPdf,
  fetchInterviewFinalReport,
  togglePracticeActivity,
} from '../services/analyticsService'
import { requestAnswerEvaluation } from '../services/evaluationService'

export function InterviewFinalReportPage() {
  const { interviewId } = useParams()
  const { showToast } = useToast()
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [expandedQuestionId, setExpandedQuestionId] = useState(null)
  const [evaluatingId, setEvaluatingId] = useState(null)
  const [evalError, setEvalError] = useState(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [pdfError, setPdfError] = useState(null)
  const [togglingActivityId, setTogglingActivityId] = useState(null)

  const applyReport = useCallback((res) => {
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setError(null)
    setReport(res.data)
    setExpandedQuestionId((prev) => {
      if (prev) return prev
      return res.data?.questionReports?.[0]?.questionId || null
    })
  }, [])

  const reloadReport = useCallback(async () => {
    if (!interviewId) return
    const res = await fetchInterviewFinalReport(interviewId)
    applyReport(res)
  }, [interviewId, applyReport])

  useEffect(() => {
    if (!interviewId) return undefined
    let cancelled = false
    fetchInterviewFinalReport(interviewId).then((res) => {
      if (!cancelled) {
        applyReport(res)
      }
    })
    return () => {
      cancelled = true
    }
  }, [interviewId, applyReport])

  async function handleDownloadPdf() {
    if (!interviewId || downloadingPdf) return
    setPdfError(null)
    setDownloadingPdf(true)
    const res = await downloadInterviewReportPdf(interviewId)
    setDownloadingPdf(false)
    if (!res.ok) {
      setPdfError(res.error)
    } else {
      showToast({
        title: 'PDF Report Downloaded',
        description: 'Summary exported using verified evaluation data.',
        variant: 'success',
      })
    }
  }

  async function handleEvaluateQuestion(q) {
    setEvalError(null)
    setExpandedQuestionId(q.questionId)
    setEvaluatingId(q.questionId)
    const res = await requestAnswerEvaluation(interviewId, q.answerId, {
      role: report?.metadata?.role,
      experience: report?.metadata?.experience,
      category: q.category || report?.metadata?.interviewType,
      difficulty: report?.metadata?.difficulty,
    })
    setEvaluatingId(null)
    if (!res.ok) {
      setEvalError(res.error)
      return
    }
    await reloadReport()
  }

  async function handleToggleActivity(activityId, completed) {
    setTogglingActivityId(activityId)
    await togglePracticeActivity(activityId, completed)
    await reloadReport()
    setTogglingActivityId(null)
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton variant="chart" />
        <LoadingSkeleton variant="card" count={4} />
      </div>
    )
  }

  if (error || !report) {
    return (
      <GlassCard className="p-6 sm:p-8">
        <EmptyState
          icon={FileText}
          title="Interview report not found"
          description={
            error ||
            'No saved interview session was found for this identifier.'
          }
          action={
            <PrimaryButton to="/interviews/history">
              Back to Interview History
            </PrimaryButton>
          }
          secondaryAction={
            <SecondaryButton to="/analytics">Open Analytics</SecondaryButton>
          }
        />
      </GlassCard>
    )
  }

  const radarData = (report.categoryAverages || []).map((c) => ({
    subject: c.label,
    score: c.averageScore ?? 0,
    fullMark: 100,
  }))

  const statusBadge =
    report.completionStatus === 'complete'
      ? { variant: 'success', label: 'Complete Report' }
      : report.completionStatus === 'partially_evaluated'
        ? { variant: 'isolated', label: 'Partially Evaluated' }
        : { variant: 'warning', label: 'Incomplete · No Evaluations' }

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <GlassCard className="p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#F4F6FF]/8 pb-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                variant={statusBadge.variant}
                label={statusBadge.label}
              />
              <span className="font-mono text-xs text-[#9BA7C0]">
                {new Date(report.interviewDate).toLocaleString()}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-[#F4F6FF] sm:text-2xl">
              Final Interview Report · {report.metadata.role}
            </h2>
            <p className="mt-1 text-xs text-[#9BA7C0] sm:text-sm">
              {report.metadata.interviewType} Track · {report.metadata.experience}{' '}
              · {report.metadata.difficulty} · Target {report.durationMinutes}m (
              {report.actualRecordingSeconds}s recorded)
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <PrimaryButton
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              ariaLabel="Download report as PDF"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </PrimaryButton>

            <SecondaryButton
              onClick={() => window.print()}
              ariaLabel="Print report"
            >
              <Printer className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
              <span>Print Report</span>
            </SecondaryButton>

            <SecondaryButton to="/analytics">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Analytics</span>
            </SecondaryButton>
          </div>
        </div>

        {/* Shareable link protection notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/80 px-4 py-3 text-xs text-[#9BA7C0]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#8157F5]" aria-hidden="true" />
          <span>{report.shareNote}</span>
        </div>

        {pdfError && (
          <p role="alert" className="mt-3 text-xs font-medium text-[#EF4444]">
            {pdfError}
          </p>
        )}

        {report.isIncompleteReport && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#F59E0B]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              This interview report is incomplete because none of the submitted
              answers have been evaluated by AI yet. Evaluate individual
              questions below to generate scores.
            </span>
          </div>
        )}
      </GlassCard>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Overall Interview Score"
          value={
            report.overallInterviewScore !== null
              ? `${report.overallInterviewScore}/100`
              : 'Incomplete'
          }
          subtext={`Average answer score: ${report.averageAnswerScore !== null ? `${report.averageAnswerScore}/100` : '—'}`}
          accent="cyan"
        />
        <StatCard
          label="Questions Completed"
          value={`${report.questionsAnswered} / ${report.totalQuestions}`}
          subtext={`${report.questionsSkipped} skipped · ${report.evaluatedCount} evaluated`}
          accent="violet"
        />
        <StatCard
          label="Strongest Category"
          value={report.strongestCategory?.label || '—'}
          subtext={
            report.strongestCategory
              ? `${report.strongestCategory.averageScore}/100 average`
              : 'Pending evaluation'
          }
          accent="success"
        />
        <StatCard
          label="Weakest Category"
          value={report.weakestCategory?.label || '—'}
          subtext={
            report.weakestCategory
              ? `${report.weakestCategory.averageScore}/100 average`
              : 'Pending evaluation'
          }
          accent="warning"
        />
      </div>

      {/* Performance Breakdown Radar + Criterion Bars */}
      <GlassCard className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <SectionHeader
            title="Category Performance Breakdown"
            subtitle="5-dimension averages computed strictly from verified evaluation records in this interview"
            badge={<StatusBadge variant="connected" label="Verified Evaluation Data" />}
          />
          <InfoTooltip
            label="Weighted overall scoring formula"
            text="Overall Score = Relevance (25%) + Clarity (20%) + Depth (20%) + Structure (15%) + Technical Accuracy (20%)."
          />
        </div>

        {!report.isIncompleteReport ? (
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <figure className="h-64 w-full lg:col-span-5">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(244,246,255,0.12)" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: '#9BA7C0', fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: '#9BA7C0', fontSize: 10 }}
                  />
                  <Radar
                    name="Average Criterion Score"
                    dataKey="score"
                    stroke="#32C5F4"
                    fill="#8157F5"
                    fillOpacity={0.35}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#9BA7C0' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1020',
                      borderColor: 'rgba(244,246,255,0.14)',
                      borderRadius: '12px',
                      color: '#F4F6FF',
                      fontSize: '12px',
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
              <figcaption className="sr-only">
                Radar breakdown showing {report.strongestCategory?.label || 'N/A'} as strongest and{' '}
                {report.weakestCategory?.label || 'N/A'} as lowest dimension.
              </figcaption>
            </figure>

            <div className="space-y-3.5 lg:col-span-7">
              {report.categoryAverages.map((cat) => (
                <div key={cat.criterion}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F4F6FF]">
                      {cat.label}{' '}
                      <span className="font-mono text-[#9BA7C0]">
                        ({cat.weightPercent}%)
                      </span>
                    </span>
                    <span className="font-mono font-bold text-[#32C5F4]">
                      {cat.averageScore !== null
                        ? `${cat.averageScore} / 100`
                        : 'Pending'}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#10182B]">
                    <div
                      style={{ width: `${cat.averageScore ?? 0}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#8157F5] to-[#32C5F4]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#9BA7C0]">
            Category breakdown will render automatically once at least one
            question is evaluated.
          </p>
        )}
      </GlassCard>

      {/* Speaking Activity Summary (Real Recorded Data Only) */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader
            title="Speaking & Delivery Snapshot"
            subtitle="Reflects actual recorded audio duration and submitted answer length from this session"
            badge={
              <StatusBadge
                variant={report.actualRecordingSeconds > 0 ? 'isolated' : 'planned'}
                label={
                  report.actualRecordingSeconds > 0
                    ? `${report.actualRecordingSeconds}s Voice Recorded`
                    : 'Text / No Mic Recording'
                }
              />
            }
          />
          <SecondaryButton to="/voice-coach">
            <Mic className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <span>Open Speaking Coach</span>
          </SecondaryButton>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Recorded Speaking Time</span>
            <p className="mt-1 font-mono text-base font-bold text-[#F4F6FF]">
              {report.actualRecordingSeconds}s
            </p>
          </div>
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Total Submitted Words</span>
            <p className="mt-1 font-mono text-base font-bold text-[#32C5F4]">
              {(report.questionReports || []).reduce((acc, q) => acc + (q.wordCount || 0), 0)}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Voice Pace Drills</span>
            <p className="mt-1 text-xs leading-relaxed text-[#9BA7C0]">
              Dedicated WPM, filler-word, and pause charts are tracked in Speaking Coach.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Distinction Banner + Personalized Practice Plan */}
      <div className="space-y-3">
        <div className="rounded-xl border border-[#8157F5]/25 bg-[#10182B]/90 px-4 py-3 text-xs leading-relaxed text-[#9BA7C0]">
          <strong className="text-[#F4F6FF]">Results vs. Coaching Guidance:</strong> Scores
          above reflect your actual saved evaluations. The plan below contains{' '}
          <strong className="text-[#32C5F4]">
            {report.improvementPlan?.aiGenerated
              ? 'AI-assisted recommendations'
              : 'rule-based recommendations'}
          </strong>{' '}
          for study prioritization and does not guarantee hiring outcomes.
        </div>
        <ImprovementPlanCard
          plan={report.improvementPlan}
          togglingId={togglingActivityId}
          onToggleActivity={handleToggleActivity}
        />
      </div>

      {/* Question-Level Analytics */}
      <GlassCard className="p-6">
        <SectionHeader
          title="Question-Level Analytics"
          subtitle="Open any individual question to inspect detailed scores, STAR analysis, and improved sample answer"
          className="mb-4"
        />

        <div className="space-y-3">
          {report.questionReports.map((q) => {
            const isOpen = expandedQuestionId === q.questionId
            const isEvaluating = evaluatingId === q.questionId

            return (
              <div
                key={q.answerId}
                className="rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#32C5F4]">
                        Question {q.questionNumber} · {q.category}
                      </span>
                      <StatusBadge
                        variant={q.evaluation ? 'success' : 'warning'}
                        label={
                          q.evaluation
                            ? `${q.evaluation.overallScore.toFixed(1)}/100 · ${q.evaluation.performanceLabel}`
                            : 'Pending Evaluation'
                        }
                      />
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#F4F6FF]">
                      {q.questionPrompt}
                    </p>
                  </div>

                  <div className="no-print flex items-center gap-2">
                    {!q.evaluation && (
                      <PrimaryButton
                        disabled={isEvaluating}
                        onClick={() => handleEvaluateQuestion(q)}
                      >
                        {isEvaluating ? 'Evaluating...' : 'Evaluate with AI'}
                      </PrimaryButton>
                    )}

                    <SecondaryButton
                      onClick={() =>
                        setExpandedQuestionId(isOpen ? null : q.questionId)
                      }
                      ariaLabel={
                        isOpen
                          ? `Collapse question ${q.questionNumber} report`
                          : `Open question ${q.questionNumber} report`
                      }
                    >
                      <span>{isOpen ? 'Hide Report' : 'Open Question Report'}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </SecondaryButton>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 border-t border-[#F4F6FF]/8 pt-4">
                    <EvaluationResultsPanel
                      evaluation={q.evaluation}
                      isLoading={isEvaluating}
                      error={
                        !q.evaluation && evalError
                          ? evalError
                          : !q.evaluation
                            ? {
                                code: 'PENDING_EVALUATION',
                                message:
                                  'This question has not been evaluated by AI yet. Click "Evaluate with AI" above to run evaluation.',
                              }
                            : null
                      }
                      onRetry={() => handleEvaluateQuestion(q)}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </GlassCard>
    </div>
  )
}
