import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Compass,
  Target,
} from 'lucide-react'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

const TYPE_TO_SLUG = {
  HR: 'hr',
  Technical: 'technical',
  Behavioural: 'behavioural',
  Coding: 'coding',
  'System Design': 'system-design',
  Mixed: 'mixed',
}

export function ImprovementPlanCard({ plan, onToggleActivity, togglingId = null }) {
  if (!plan?.hasData) {
    return (
      <GlassCard className="p-6">
        <SectionHeader
          title="Personalized Improvement Plan"
          subtitle="Actionable practice priorities generated from your evaluated answers"
          badge={<StatusBadge variant="planned" label="Awaiting Evaluations" />}
          className="mb-5"
        />
        <EmptyState
          icon={Compass}
          title="No evaluation data for a practice plan yet"
          description={
            plan?.message ||
            'Complete and evaluate at least one interview answer to unlock top improvement priorities, recommended topics, and trackable weekly goals.'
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

  const nextTrack = plan.recommendedNextInterviewType?.interviewType || 'Technical'
  const nextSlug = TYPE_TO_SLUG[nextTrack] || 'technical'
  const progress = plan.progressSummary || {
    completedActivities: 0,
    totalActivities: 0,
    completionPercent: 0,
  }

  return (
    <GlassCard className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
        <SectionHeader
          title="Personalized Improvement Plan"
          subtitle={
            plan.label ||
            'Practice priorities derived directly from your evaluated dimension scores'
          }
          badge={
            <StatusBadge
              variant={plan.aiGenerated ? 'isolated' : 'active'}
              label={plan.aiGenerated ? 'AI-Assisted' : 'Rule-Based · Real Scores'}
            />
          }
        />

        <div className="text-right">
          <span className="block text-[11px] uppercase tracking-wider text-[#9BA7C0]">
            Activity Progress
          </span>
          <span className="font-mono text-sm font-bold text-[#32C5F4]">
            {progress.completedActivities} / {progress.totalActivities} (
            {progress.completionPercent}%)
          </span>
        </div>
      </div>

      {/* Top 3 Improvement Priorities */}
      <div className="mt-5">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9BA7C0]">
          <Target className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          <span>Top Improvement Priorities</span>
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {(plan.topPriorities || []).map((priority) => (
            <div
              key={priority.rank}
              className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#8157F5]">
                  Priority #{priority.rank}
                </span>
                <span className="font-mono text-xs font-bold text-[#F59E0B]">
                  {priority.currentAverage}/100
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#F4F6FF]">
                {priority.criterion}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#9BA7C0]">
                {priority.reason}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Practice Activities Checklist + Weekly Goals & Topics */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9BA7C0]">
            Suggested Practice Activities (Trackable)
          </h3>
          <div className="mt-3 space-y-2.5">
            {(plan.practiceActivities || []).map((act) => {
              const isBusy = togglingId === act.id
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={!onToggleActivity || isBusy}
                  onClick={() => onToggleActivity?.(act.id, !act.completed)}
                  aria-pressed={act.completed}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                    act.completed
                      ? 'border-[#22C55E]/40 bg-[#22C55E]/10'
                      : 'border-[#F4F6FF]/8 bg-[#10182B]/80 hover:border-[#8157F5]/45'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {act.completed ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#9BA7C0]"
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <p
                        className={`text-xs font-semibold sm:text-sm ${
                          act.completed
                            ? 'text-[#9BA7C0] line-through'
                            : 'text-[#F4F6FF]'
                        }`}
                      >
                        {act.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9BA7C0]">
                        Focus: {act.targetCriterion} · ~{act.estimatedMinutes}{' '}
                        min
                      </p>
                    </div>
                  </div>
                  <StatusBadge
                    variant={act.completed ? 'success' : 'planned'}
                    label={act.completed ? 'Done' : 'To Do'}
                  />
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#32C5F4]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Recommended Topics</span>
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#F4F6FF]">
              {(plan.recommendedTopics || []).map((topic, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8157F5]" />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D6C7FF]">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Weekly Learning Goals</span>
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
              {(plan.weeklyGoals || []).map((goal, idx) => (
                <li key={idx}>• {goal}</li>
              ))}
            </ul>
          </div>

          {plan.recommendedNextInterviewType && (
            <div className="rounded-xl border border-[#8157F5]/35 bg-gradient-to-br from-[#8157F5]/16 to-[#10182B] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#32C5F4]">
                Recommended Next Interview
              </p>
              <p className="mt-1 text-sm font-bold text-[#F4F6FF]">
                {nextTrack} Interview
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#9BA7C0]">
                {plan.recommendedNextInterviewType.reason}
              </p>
              <div className="mt-3">
                <PrimaryButton to={`/interview/setup?category=${nextSlug}`}>
                  <span>Practice {nextTrack}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  )
}
