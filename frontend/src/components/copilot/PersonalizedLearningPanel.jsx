import {
  CalendarCheck,
  CheckCircle2,
  Circle,
  Compass,
  RefreshCw,
  Target,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { togglePracticeActivity } from '../../services/analyticsService'
import { fetchCopilotRecommendations } from '../../services/copilotService'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { LoadingSkeleton } from '../ui/LoadingSkeleton'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { StatusBadge } from '../ui/StatusBadge'

export function PersonalizedLearningPanel() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [togglingId, setTogglingId] = useState(null)

  const loadRecommendations = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await fetchCopilotRecommendations()
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setData(res.data)
  }, [])

  useEffect(() => {
    let active = true
    fetchCopilotRecommendations().then((res) => {
      if (!active) return
      setLoading(false)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setData(res.data)
    })
    return () => {
      active = false
    }
  }, [])

  async function handleToggleTask(taskId, nextCompleted) {
    setTogglingId(taskId)
    const res = await togglePracticeActivity(taskId, nextCompleted)
    setTogglingId(null)
    if (res.ok) {
      await loadRecommendations()
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton variant="card" count={2} />
      </div>
    )
  }

  if (error) {
    return (
      <GlassCard className="p-6">
        <p className="text-sm font-semibold text-[#EF4444]">
          Unable to load personalized recommendations
        </p>
        <p className="mt-1 text-xs text-[#9BA7C0]">{error.message}</p>
        <div className="mt-4">
          <SecondaryButton onClick={loadRecommendations}>Retry</SecondaryButton>
        </div>
      </GlassCard>
    )
  }

  if (!data?.hasEvaluationData) {
    return (
      <GlassCard className="p-6">
        <EmptyState
          icon={Compass}
          title="No evaluated interviews recorded yet"
          description={
            data?.advisoryDisclaimer ||
            'Complete and evaluate at least one interview answer so your Learning Assistant can identify real strengths and weak areas.'
          }
          action={
            <PrimaryButton to="/interview/setup">
              Start Practice Interview
            </PrimaryButton>
          }
        />
      </GlassCard>
    )
  }

  const vp = data.verifiedPerformance
  const plan = data.learningPlan
  const progress = data.practiceProgress

  return (
    <div className="space-y-5">
      {/* Verified Performance Snapshot */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
                Verified Evaluation Performance
              </h2>
              <StatusBadge variant="connected" label="Real Saved Scores" />
            </div>
            <p className="mt-1 text-xs text-[#9BA7C0]">
              Calculated directly from {vp.evaluatedCount} evaluated answer
              {vp.evaluatedCount === 1 ? '' : 's'} across {vp.totalInterviews} session
              {vp.totalInterviews === 1 ? '' : 's'}.
            </p>
          </div>
          <SecondaryButton onClick={loadRecommendations}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </SecondaryButton>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Evaluated Answers</span>
            <p className="mt-1 font-mono text-lg font-bold text-[#F4F6FF]">
              {vp.evaluatedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Average Score</span>
            <p className="mt-1 font-mono text-lg font-bold text-[#32C5F4]">
              {vp.averageInterviewScore ?? '—'}%
            </p>
          </div>
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Strongest Area</span>
            <p className="mt-1 text-sm font-semibold text-[#22C55E]">
              {vp.strongestCategory?.label || '—'}
            </p>
          </div>
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3.5">
            <span className="text-[11px] text-[#9BA7C0]">Needs Focus</span>
            <p className="mt-1 text-sm font-semibold text-[#F59E0B]">
              {vp.weakestCategory?.label || '—'}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Recommendations Card */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
                Personalized Learning Recommendations
              </h3>
              <StatusBadge
                variant={data.aiGenerated ? 'isolated' : 'active'}
                label={
                  data.aiGenerated
                    ? 'AI-Assisted Plan'
                    : 'Rule-Based from Scores'
                }
              />
            </div>
            <p className="mt-1 text-xs text-[#9BA7C0]">
              {data.advisoryDisclaimer}
            </p>
          </div>

          <div className="text-right">
            <span className="block text-[11px] text-[#9BA7C0]">Task Progress</span>
            <span className="font-mono text-sm font-bold text-[#32C5F4]">
              {progress.completedActivities} / {progress.totalActivities} (
              {progress.completionPercent}%)
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#32C5F4]">
              Daily Practice Tasks
            </p>
            <div className="mt-2.5 space-y-2">
              {(progress.activities?.length > 0
                ? progress.activities
                : plan.dailyPracticeTasks
              ).map((task) => {
                const isDone = Boolean(task.completed)
                return (
                  <button
                    key={task.id}
                    type="button"
                    disabled={togglingId === task.id}
                    onClick={() => handleToggleTask(task.id, !isDone)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3 text-left text-xs transition hover:border-[#32C5F4]/40"
                  >
                    {isDone ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#9BA7C0]" />
                    )}
                    <span
                      className={
                        isDone ? 'text-[#9BA7C0] line-through' : 'text-[#F4F6FF]'
                      }
                    >
                      {task.title}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8157F5]">
                Recommended Topics & Categories
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {plan.recommendedQuestionCategories.map((cat) => (
                  <StatusBadge key={cat} variant="isolated" label={cat} />
                ))}
              </div>
              <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs text-[#E2E8F8]">
                {plan.recommendedTopics.map((topic, idx) => (
                  <li key={idx}>{topic}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#32C5F4]">
                Weekly Learning Goals & Revision
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#E2E8F8]">
                {plan.weeklyLearningGoals.map((goal, idx) => (
                  <li key={`g_${idx}`}>{goal}</li>
                ))}
                {plan.revisionSuggestions.map((rev, idx) => (
                  <li key={`r_${idx}`} className="text-[#9BA7C0]">
                    {rev}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  )
}
