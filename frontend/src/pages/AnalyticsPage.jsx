import {
  ArrowRight,
  Award,
  BarChart3,
  Clock,
  Filter,
  MessageSquare,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ImprovementPlanCard } from '../components/analytics/ImprovementPlanCard'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  fetchAnalyticsOverview,
  fetchAnalyticsPerformance,
  fetchImprovementPlan,
  togglePracticeActivity,
} from '../services/analyticsService'

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
]

const CATEGORY_OPTIONS = [
  'all',
  'HR',
  'Technical',
  'Behavioural',
  'Coding',
  'System Design',
  'Mixed',
]

const DIFFICULTY_OPTIONS = ['all', 'Easy', 'Medium', 'Hard', 'Expert']

export function AnalyticsPage() {
  const [filters, setFilters] = useState({
    range: 'all',
    category: 'all',
    difficulty: 'all',
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [overview, setOverview] = useState(null)
  const [performance, setPerformance] = useState(null)
  const [plan, setPlan] = useState(null)
  const [togglingId, setTogglingId] = useState(null)

  const applyPayload = useCallback(([ovRes, perfRes, planRes]) => {
    setLoading(false)
    if (!ovRes.ok || !perfRes.ok || !planRes.ok) {
      setError(
        ovRes.error || perfRes.error || planRes.error || 'Failed to load analytics.'
      )
      return
    }
    setError(null)
    setOverview(ovRes.data)
    setPerformance(perfRes.data)
    setPlan(planRes.data)
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchAnalyticsOverview(filters),
      fetchAnalyticsPerformance(filters),
      fetchImprovementPlan(filters),
    ]).then((results) => {
      if (!cancelled) {
        applyPayload(results)
      }
    })
    return () => {
      cancelled = true
    }
  }, [filters, applyPayload])

  function updateFilter(key, value) {
    setLoading(true)
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  async function handleToggleActivity(activityId, completed) {
    setTogglingId(activityId)
    const res = await togglePracticeActivity(activityId, completed)
    setTogglingId(null)
    if (res.ok && res.data?.plan) {
      setPlan(res.data.plan)
    }
  }

  const totalInterviews = overview?.totalInterviews ?? 0
  const avgScore =
    overview?.averageInterviewScore !== null &&
    overview?.averageInterviewScore !== undefined
      ? `${overview.averageInterviewScore}/100`
      : '—'
  const practiceTime = `${overview?.totalPracticeMinutes ?? 0}m`
  const bestScore =
    overview?.bestInterviewScore !== null &&
    overview?.bestInterviewScore !== undefined
      ? `${overview.bestInterviewScore}/100`
      : '—'
  const trendLabel = overview?.improvementTrend?.formatted || '—'

  const hasEvalData = Boolean(performance?.hasData)
  const sortedCategories = [...(performance?.categoryAverages || [])]
    .filter((c) => c.averageScore !== null)
    .sort((a, b) => b.averageScore - a.averageScore)

  const strongestSkills = sortedCategories.slice(0, 2)
  const improvementSkills = [...sortedCategories].reverse().slice(0, 2)

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <GlassCard className="p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8157F5]/18 text-[#32C5F4]">
              <Filter className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#F4F6FF]">
                Analytics Filters
              </h2>
              <p className="text-xs text-[#9BA7C0]">
                Metrics reflect actual evaluated sessions only
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Date Range */}
            <div
              className="flex flex-wrap gap-1 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-1"
              role="group"
              aria-label="Date range filter"
            >
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateFilter('range', opt.value)}
                  aria-pressed={filters.range === opt.value}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    filters.range === opt.value
                      ? 'bg-[#8157F5] text-[#F4F6FF]'
                      : 'text-[#9BA7C0] hover:text-[#F4F6FF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Category Select */}
            <select
              aria-label="Filter by interview category"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-2 text-xs text-[#F4F6FF] focus:border-[#32C5F4] focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            {/* Difficulty Select */}
            <select
              aria-label="Filter by difficulty"
              value={filters.difficulty}
              onChange={(e) => updateFilter('difficulty', e.target.value)}
              className="rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-2 text-xs text-[#F4F6FF] focus:border-[#32C5F4] focus:outline-none"
            >
              {DIFFICULTY_OPTIONS.map((diff) => (
                <option key={diff} value={diff}>
                  {diff === 'all' ? 'All Difficulties' : diff}
                </option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {error && (
        <GlassCard className="border-[#EF4444]/40 p-5 text-xs text-[#EF4444]">
          {error}
        </GlassCard>
      )}

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {loading ? (
          <LoadingSkeleton variant="card" count={5} />
        ) : (
          <>
            <StatCard
              label="Total Interviews"
              value={totalInterviews}
              subtext={`${overview?.evaluatedInterviews ?? 0} evaluated`}
              icon={MessageSquare}
              accent="violet"
            />
            <StatCard
              label="Average Score"
              value={avgScore}
              subtext="Across evaluated interviews"
              icon={Award}
              accent="cyan"
            />
            <StatCard
              label="Practice Time"
              value={practiceTime}
              subtext={`${overview?.totalAnswersSubmitted ?? 0} answers submitted`}
              icon={Clock}
              accent="violet"
            />
            <StatCard
              label="Best Score"
              value={bestScore}
              subtext="Highest session average"
              icon={Trophy}
              accent="success"
            />
            <StatCard
              label="Improvement Trend"
              value={trendLabel}
              subtext={
                overview?.improvementTrend
                  ? 'First vs latest evaluated'
                  : 'Needs 2+ evaluated sessions'
              }
              icon={TrendingUp}
              accent="cyan"
            />
          </>
        )}
      </div>

      {/* Charts Grid: Score Progression (Line) + Skill Radar */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <LoadingSkeleton variant="chart" className="lg:col-span-7" />
          <LoadingSkeleton variant="chart" className="lg:col-span-5" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Line Chart: Score Progression */}
          <GlassCard className="p-6 lg:col-span-7">
            <SectionHeader
              title="Score Progression Across Interviews"
              subtitle={
                performance?.trendSummary?.message ||
                'Real chronological average scores'
              }
              badge={
                <StatusBadge
                  variant={
                    performance?.trendSummary?.status === 'improving'
                      ? 'success'
                      : performance?.trendSummary?.status === 'declining'
                        ? 'warning'
                        : 'planned'
                  }
                  label={
                    performance?.trendSummary?.status === 'improving'
                      ? 'Improving'
                      : performance?.trendSummary?.status === 'declining'
                        ? 'Declining'
                        : performance?.trendSummary?.status === 'stable'
                          ? 'Stable'
                          : 'Needs 2+ Sessions'
                  }
                />
              }
              className="mb-4"
            />

            {performance?.progressionSeries?.length > 0 ? (
              <div className="h-72 w-full" aria-label="Score progression line chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={performance.progressionSeries}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(244,246,255,0.06)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      stroke="#9BA7C0"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#9BA7C0"
                      fontSize={11}
                      domain={[0, 100]}
                      tickLine={false}
                    />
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
                      dataKey="averageScore"
                      name="Interview Score"
                      stroke="#32C5F4"
                      strokeWidth={3}
                      dot={{ r: 5, fill: '#8157F5', stroke: '#32C5F4', strokeWidth: 2 }}
                      activeDot={{ r: 7 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="No evaluated score progression yet"
                description="Complete and evaluate interviews in the Interview Room to track your real score trajectory here."
                action={<PrimaryButton to="/interview/setup">Start Interview</PrimaryButton>}
              />
            )}
          </GlassCard>

          {/* Radar Chart: Skill Distribution */}
          <GlassCard className="p-6 lg:col-span-5">
            <SectionHeader
              title="Skill Distribution Radar"
              subtitle="Average scores across Relevance, Clarity, Depth, Structure & Technical Accuracy"
              className="mb-4"
            />

            {hasEvalData ? (
              <>
                <div className="h-64 w-full" aria-label="Skill distribution radar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={performance.radarData}>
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
                        name="Average Score"
                        dataKey="score"
                        stroke="#8157F5"
                        fill="#32C5F4"
                        fillOpacity={0.28}
                      />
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
                </div>

                {/* Accessible text summary */}
                <p className="mt-2 text-center text-xs text-[#9BA7C0]">
                  Strongest:{' '}
                  <strong className="text-[#22C5F4]">
                    {performance.strongestCategory?.label} (
                    {performance.strongestCategory?.averageScore})
                  </strong>{' '}
                  · Weakest:{' '}
                  <strong className="text-[#F59E0B]">
                    {performance.weakestCategory?.label} (
                    {performance.weakestCategory?.averageScore})
                  </strong>
                </p>
              </>
            ) : (
              <EmptyState
                icon={BarChart3}
                title="Skill radar awaits evaluations"
                description="Once answers are evaluated, all five criterion averages will plot here."
              />
            )}
          </GlassCard>
        </div>
      )}

      {/* Category Comparison Bar Chart + Strongest / Areas Needing Improvement */}
      {!loading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <GlassCard className="p-6 lg:col-span-7">
            <SectionHeader
              title="Interview Category Breakdown"
              subtitle="Average score comparison across interview tracks"
              className="mb-4"
            />

            {performance?.interviewCategoryBreakdown?.length > 0 ? (
              <div className="h-64 w-full" aria-label="Category comparison bar chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={performance.interviewCategoryBreakdown}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(244,246,255,0.06)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="category"
                      stroke="#9BA7C0"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#9BA7C0"
                      fontSize={11}
                      domain={[0, 100]}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B1020',
                        borderColor: 'rgba(244,246,255,0.14)',
                        borderRadius: '12px',
                        color: '#F4F6FF',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="averageScore"
                      name="Average Score"
                      fill="#8157F5"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                icon={BarChart3}
                title="No category comparison data yet"
                description="Evaluate interviews across different tracks to compare category performance."
              />
            )}
          </GlassCard>

          <div className="space-y-6 lg:col-span-5">
            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-[#22C5F4]">
                Strongest Skills
              </h3>
              {strongestSkills.length > 0 ? (
                <div className="mt-3 space-y-2.5">
                  {strongestSkills.map((item) => (
                    <div
                      key={item.criterion}
                      className="flex items-center justify-between rounded-xl border border-[#22C5F4]/25 bg-[#10182B] px-4 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#F4F6FF]">
                        {item.label}
                      </span>
                      <span className="font-mono font-bold text-[#22C5F4]">
                        {item.averageScore} / 100
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#9BA7C0]">
                  Available after your first evaluated response.
                </p>
              )}
            </GlassCard>

            <GlassCard className="p-5">
              <h3 className="text-sm font-semibold text-[#F59E0B]">
                Areas Requiring Improvement
              </h3>
              {improvementSkills.length > 0 ? (
                <div className="mt-3 space-y-2.5">
                  {improvementSkills.map((item) => (
                    <div
                      key={item.criterion}
                      className="flex items-center justify-between rounded-xl border border-[#F59E0B]/25 bg-[#10182B] px-4 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#F4F6FF]">
                        {item.label}
                      </span>
                      <span className="font-mono font-bold text-[#F59E0B]">
                        {item.averageScore} / 100
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#9BA7C0]">
                  Available after your first evaluated response.
                </p>
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {/* Personalized Improvement Plan */}
      {!loading && (
        <ImprovementPlanCard
          plan={plan}
          togglingId={togglingId}
          onToggleActivity={handleToggleActivity}
        />
      )}

      {/* Recent Interview Activity with Final Report Links */}
      {!loading && (
        <GlassCard className="p-6">
          <SectionHeader
            title="Recent Interview Activity"
            subtitle="Open a completed or incomplete session's Final Report and PDF export"
            className="mb-4"
          />

          {overview?.recentActivity?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#F4F6FF]/8 text-[11px] uppercase tracking-wider text-[#9BA7C0]">
                    <th className="pb-3 pr-4">Role & Track</th>
                    <th className="pb-3 pr-4">Difficulty</th>
                    <th className="pb-3 pr-4">Progress</th>
                    <th className="pb-3 pr-4">Avg Score</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Final Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F6FF]/6">
                  {overview.recentActivity.map((item) => (
                    <tr key={item.interviewId}>
                      <td className="py-3.5 pr-4 font-semibold text-[#F4F6FF]">
                        {item.role} ·{' '}
                        <span className="text-[#32C5F4]">
                          {item.interviewType}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-[#9BA7C0]">
                        {item.difficulty}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-[#9BA7C0]">
                        {item.questionsAnswered}/{item.totalQuestions} Qs (
                        {item.evaluatedCount} eval)
                      </td>
                      <td className="py-3.5 pr-4 font-mono font-semibold text-[#32C5F4]">
                        {item.averageScore !== null
                          ? `${item.averageScore}/100`
                          : '—'}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge
                          variant={
                            item.completionStatus === 'complete'
                              ? 'success'
                              : item.completionStatus === 'partially_evaluated'
                                ? 'isolated'
                                : 'warning'
                          }
                          label={item.completionStatus.replace('_', ' ')}
                        />
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          to={`/interviews/${item.interviewId}/report`}
                          className="inline-flex items-center gap-1 font-semibold text-[#32C5F4] hover:underline"
                        >
                          <span>Final Report</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={MessageSquare}
              title="No matching interview sessions found"
              description="Adjust your filters or complete a new interview session to see real activity."
              action={<PrimaryButton to="/interview/setup">Start Interview</PrimaryButton>}
            />
          )}
        </GlassCard>
      )}
    </div>
  )
}
