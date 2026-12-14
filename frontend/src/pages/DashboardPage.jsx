import { motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Clock,
  Code2,
  Compass,
  FileText,
  History,
  MessageSquare,
  Mic,
  Network,
  Play,
  PlayCircle,
  Sparkles,
  Terminal,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AIOrb } from '../components/ui/AIOrb'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  fetchAnalyticsOverview,
  fetchAnalyticsPerformance,
} from '../services/analyticsService'

const HERO_PARTICLES = [
  { id: 1, top: '18%', left: '12%', size: 4, delay: 0 },
  { id: 2, top: '70%', left: '24%', size: 3, delay: 0.8 },
  { id: 3, top: '28%', left: '54%', size: 5, delay: 1.4 },
  { id: 4, top: '76%', left: '72%', size: 3, delay: 0.4 },
  { id: 5, top: '20%', left: '84%', size: 4, delay: 1.1 },
]

const INTERVIEW_CATEGORIES = [
  {
    slug: 'hr',
    title: 'HR Interview',
    description:
      'Practice career narrative, culture alignment, motivation, and compensation conversations.',
    icon: Users,
    accent: 'from-[#8157F5]/20 to-[#8157F5]/5',
    iconColor: 'text-[#8157F5]',
  },
  {
    slug: 'technical',
    title: 'Technical Interview',
    description:
      'Deep-dive on architecture, language internals, databases, APIs, and production debugging.',
    icon: Terminal,
    accent: 'from-[#32C5F4]/20 to-[#32C5F4]/5',
    iconColor: 'text-[#32C5F4]',
  },
  {
    slug: 'behavioural',
    title: 'Behavioural Interview',
    description:
      'Structure leadership, conflict resolution, and ownership stories using STAR clarity.',
    icon: Sparkles,
    accent: 'from-[#8157F5]/20 to-[#32C5F4]/10',
    iconColor: 'text-[#D6C7FF]',
  },
  {
    slug: 'coding',
    title: 'Coding Interview',
    description:
      'Walk through algorithms, data structures, edge cases, and complexity trade-offs aloud.',
    icon: Code2,
    accent: 'from-[#32C5F4]/20 to-[#8157F5]/10',
    iconColor: 'text-[#32C5F4]',
  },
  {
    slug: 'system-design',
    title: 'System Design Interview',
    description:
      'Design scalable distributed systems, caching layers, queues, and fault-tolerant storage.',
    icon: Network,
    accent: 'from-[#8157F5]/20 to-[#8157F5]/5',
    iconColor: 'text-[#8157F5]',
  },
]

const RECENT_ACTIVITY_COLUMNS = [
  'Interview title',
  'Role',
  'Date',
  'Score',
  'Status',
]

const QUICK_TOOLS = [
  {
    to: '/copilot',
    title: 'AI Interview Copilot',
    description: 'Practice hints without spoilers, STAR outlines, and technical explainers.',
    icon: Bot,
    tone: 'text-[#32C5F4]',
  },
  {
    to: '/voice-coach',
    title: 'Speaking Coach',
    description: 'Measure WPM pace, filler words, and natural speaking pauses live.',
    icon: Mic,
    tone: 'text-[#8157F5]',
  },
  {
    to: '/resume-analyzer',
    title: 'Resume & JD Matcher',
    description: 'Analyze PDF/DOCX skills against target job descriptions in memory.',
    icon: FileText,
    tone: 'text-[#22C55E]',
  },
  {
    to: '/analytics',
    title: 'Performance Analytics',
    description: 'Track category trends, radar charts, and weekly practice priorities.',
    icon: BarChart3,
    tone: 'text-[#F59E0B]',
  },
]

export function DashboardPage() {
  const { snapshot } = useOutletContext()
  const [orbPreviewActive, setOrbPreviewActive] = useState(false)
  const [overview, setOverview] = useState(null)
  const [performance, setPerformance] = useState(null)
  const [analyticsError, setAnalyticsError] = useState(null)
  const shouldReduceMotion = useReducedMotion()

  const loadAnalytics = useCallback(async () => {
    setAnalyticsError(null)
    const [ovRes, perfRes] = await Promise.all([
      fetchAnalyticsOverview({ range: 'all' }),
      fetchAnalyticsPerformance({ range: 'all' }),
    ])
    if (ovRes.ok) {
      setOverview(ovRes.data)
    } else {
      setAnalyticsError(ovRes.error || 'Unable to load dashboard analytics.')
    }
    if (perfRes.ok) {
      setPerformance(perfRes.data)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchAnalyticsOverview({ range: 'all' }),
      fetchAnalyticsPerformance({ range: 'all' }),
    ]).then(([ovRes, perfRes]) => {
      if (cancelled) return
      if (ovRes.ok) setOverview(ovRes.data)
      else setAnalyticsError(ovRes.error || 'Unable to load dashboard analytics.')
      if (perfRes.ok) setPerformance(perfRes.data)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const isLoading = snapshot === null
  const recentSessions = overview?.recentActivity || []
  const performanceSeries = performance?.progressionSeries || []

  const totalInterviews = overview?.totalInterviews ?? 0
  const evaluatedCount = performance?.evaluatedCount ?? 0
  const averageScore =
    overview?.averageInterviewScore !== null &&
    overview?.averageInterviewScore !== undefined
      ? `${overview.averageInterviewScore}%`
      : '0%'
  const bestScore =
    overview?.bestInterviewScore !== null &&
    overview?.bestInterviewScore !== undefined
      ? `${overview.bestInterviewScore}%`
      : '—'
  const practiceTime = `${overview?.totalPracticeMinutes ?? 0}m`
  const improvementTrend = overview?.improvementTrend?.formatted || '—'
  const weakestArea = performance?.weakestCategory || null

  return (
    <div className="space-y-8">
      {/* 1. Hero Welcome Section */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-[#8157F5]/25 bg-gradient-to-br from-[#151D32] via-[#10182B] to-[#0B1020] p-6 shadow-2xl shadow-black/30 sm:p-8 lg:p-10"
      >
        {/* Decorative lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-[#8157F5]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#32C5F4]/12 blur-3xl"
        />

        {/* Subtle animated particles */}
        {!shouldReduceMotion &&
          HERO_PARTICLES.map((particle) => (
            <motion.span
              key={particle.id}
              aria-hidden="true"
              style={{
                top: particle.top,
                left: particle.left,
                width: particle.size,
                height: particle.size,
              }}
              animate={{
                y: [0, -10, 0],
                opacity: [0.25, 0.75, 0.25],
              }}
              transition={{
                duration: 4.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: particle.delay,
              }}
              className="pointer-events-none absolute rounded-full bg-[#32C5F4]/70"
            />
          ))}

        <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <StatusBadge
              variant="active"
              label="InterviewIQ AI Studio"
              pulse
            />
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#F4F6FF] sm:text-4xl">
              Welcome back!
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#9BA7C0] sm:text-lg">
              Your next opportunity starts with preparation.
            </p>
            <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#9BA7C0]/85 sm:text-sm">
              Choose an interview track, sharpen your technical explanations, and
              build structured confidence with your AI coaching studio.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              <PrimaryButton to="/interview/setup">
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Start New Interview</span>
              </PrimaryButton>
              <SecondaryButton to="/practice-library">
                <BookOpen className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                <span>Explore Practice Library</span>
              </SecondaryButton>
              <SecondaryButton to="/demo">
                <PlayCircle className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Hackathon Demo Mode</span>
              </SecondaryButton>
            </div>
          </div>

          {/* Floating AI Assistant Orb */}
          <motion.div
            animate={shouldReduceMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center self-center rounded-2xl border border-[#F4F6FF]/10 bg-[#151D32]/65 px-7 py-5 backdrop-blur-md lg:self-auto"
          >
            <AIOrb size="md" active={orbPreviewActive} />
            <span className="mt-3 text-xs font-semibold tracking-wide text-[#F4F6FF]">
              AI Coach Standing By
            </span>
            <span className="mt-0.5 text-[11px] text-[#9BA7C0]">
              AI Interviewer ready — configure or launch a session
            </span>
          </motion.div>
        </div>
      </motion.section>

      {/* 2. Performance Overview Stats */}
      <section aria-labelledby="performance-overview-heading">
        <SectionHeader
          title="Performance Overview"
          subtitle="Live coaching metrics update automatically once interview sessions are evaluated"
          className="mb-4"
        />

        {analyticsError && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#F59E0B]"
          >
            <span>{analyticsError}</span>
            <button
              type="button"
              onClick={loadAnalytics}
              className="rounded-lg border border-[#F59E0B]/40 px-3 py-1 font-semibold hover:bg-[#F59E0B]/15"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {isLoading ? (
            <LoadingSkeleton variant="card" count={5} />
          ) : (
            <>
              <StatCard
                label="Total Interviews"
                value={totalInterviews}
                subtext={
                  totalInterviews > 0
                    ? 'Saved mock interviews'
                    : 'No sessions recorded yet'
                }
                icon={MessageSquare}
                accent="violet"
                delay={0.04}
                badge={
                  <StatusBadge
                    variant={totalInterviews > 0 ? 'success' : 'planned'}
                    label={totalInterviews > 0 ? 'Active' : 'Empty'}
                  />
                }
              />

              <StatCard
                label="Average Score"
                value={averageScore}
                subtext="Weighted across evaluated answers"
                icon={Award}
                accent="cyan"
                delay={0.08}
                badge={
                  <StatusBadge
                    variant={evaluatedCount > 0 ? 'isolated' : 'planned'}
                    label={
                      evaluatedCount > 0
                        ? `${evaluatedCount} Evaluated`
                        : 'Awaiting data'
                    }
                  />
                }
              />

              <StatCard
                label="Best Score"
                value={bestScore}
                subtext="Highest session average achieved"
                icon={Trophy}
                accent="success"
                delay={0.1}
                badge={
                  <StatusBadge
                    variant={bestScore !== '—' ? 'success' : 'planned'}
                    label={bestScore !== '—' ? 'Verified' : 'No scores'}
                  />
                }
              />

              <StatCard
                label="Practice Time"
                value={practiceTime}
                subtext="Cumulative coaching duration"
                icon={Clock}
                accent="violet"
                delay={0.12}
                badge={
                  <StatusBadge
                    variant={totalInterviews > 0 ? 'active' : 'planned'}
                    label={
                      totalInterviews === 1
                        ? '1 session'
                        : `${totalInterviews} sessions`
                    }
                  />
                }
              />

              <StatCard
                label="Improvement Trend"
                value={improvementTrend}
                subtext="Requires 2+ evaluated sessions"
                icon={TrendingUp}
                accent="cyan"
                delay={0.16}
                badge={
                  <StatusBadge
                    variant={
                      performance?.trendSummary?.status === 'improving'
                        ? 'success'
                        : 'isolated'
                    }
                    label={
                      performance?.trendSummary?.status === 'improving'
                        ? 'Improving'
                        : 'Baseline'
                    }
                  />
                }
              />
            </>
          )}
        </div>
      </section>

      {/* 3. AI Interviewer Preview + Recharts Performance Empty State */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* AI Interviewer Preview */}
        <GlassCard as="section" className="p-6 xl:col-span-5" delay={0.18}>
          <SectionHeader
            title="AI Interviewer Preview"
            badge={
              <StatusBadge
                variant={orbPreviewActive ? 'isolated' : 'active'}
                label={orbPreviewActive ? 'Active Pulse' : 'Idle'}
                pulse={orbPreviewActive}
              />
            }
          />

          <div className="mt-6 flex flex-col items-center rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 px-5 py-7 text-center">
            <AIOrb
              size="lg"
              interactive
              active={orbPreviewActive}
              onClick={() => setOrbPreviewActive((prev) => !prev)}
              ariaLabel={
                orbPreviewActive
                  ? 'Pause AI interviewer active pulse preview'
                  : 'Activate AI interviewer active pulse preview'
              }
            />

            <h3 className="mt-5 text-lg font-bold tracking-tight text-[#F4F6FF]">
              InterviewIQ AI
            </h3>
            <p className="mt-1 text-sm font-medium text-[#32C5F4]">
              Your AI interview partner
            </p>
            <p className="mt-2 text-xs text-[#9BA7C0]">
              Ready to practice? Hover or click the orb to preview active state.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <PrimaryButton to="/interview/setup">
                <span>Start Interview</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </PrimaryButton>
              <SecondaryButton
                onClick={() => setOrbPreviewActive((prev) => !prev)}
              >
                <Activity className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                <span>{orbPreviewActive ? 'Set Idle' : 'Preview Pulse'}</span>
              </SecondaryButton>
            </div>
          </div>
        </GlassCard>

        {/* Performance Chart Section */}
        <GlassCard as="section" className="flex flex-col p-6 xl:col-span-7" delay={0.2}>
          <SectionHeader
            title="Score Trajectory"
            subtitle="Session-by-session evaluation scores powered by Recharts"
            badge={
              <StatusBadge
                variant={performanceSeries.length > 0 ? 'isolated' : 'planned'}
                label={
                  performanceSeries.length > 0
                    ? `${performanceSeries.length} Evaluated`
                    : 'No Real Data Yet'
                }
              />
            }
            action={
              <Link
                to="/analytics"
                className="text-xs font-medium text-[#32C5F4] hover:underline"
              >
                Open Analytics
              </Link>
            }
          />

          <div className="relative mt-5 flex-1 min-h-[270px] rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/70 p-4">
            {performanceSeries.length > 0 ? (
              <figure className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={performanceSeries}>
                    <CartesianGrid
                      stroke="rgba(244,246,255,0.06)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis dataKey="label" stroke="#9BA7C0" fontSize={11} />
                    <YAxis stroke="#9BA7C0" fontSize={11} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B1020',
                        borderColor: 'rgba(244,246,255,0.14)',
                        borderRadius: '12px',
                        color: '#F4F6FF',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#9BA7C0' }} />
                    <Area
                      type="monotone"
                      dataKey="averageScore"
                      name="Interview Score (%)"
                      stroke="#32C5F4"
                      fill="#8157F5"
                      fillOpacity={0.28}
                    />
                  </AreaChart>
                </ResponsiveContainer>
                <figcaption className="sr-only">
                  Score trajectory chart across {performanceSeries.length} evaluated interview
                  session(s), peaking at {bestScore} and averaging {averageScore}.
                </figcaption>
              </figure>
            ) : (
              <>
                {/* Subtle structural chart grid with zero fake data */}
                <div className="pointer-events-none h-60 w-full opacity-25">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={[]}>
                      <CartesianGrid
                        stroke="rgba(244,246,255,0.14)"
                        strokeDasharray="4 4"
                      />
                      <XAxis stroke="#9BA7C0" fontSize={11} />
                      <YAxis stroke="#9BA7C0" fontSize={11} domain={[0, 100]} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="absolute inset-0 flex items-center justify-center p-4">
                  <EmptyState
                    icon={BarChart3}
                    title="No performance chart data yet"
                    description="Complete your first AI interview session to unlock real rubric score trends and domain breakdowns."
                    className="w-full max-w-md border-[#F4F6FF]/10 bg-[#151D32]/90 py-7 backdrop-blur-md"
                    action={
                      <PrimaryButton to="/interview/setup">
                        Start Your First Interview
                      </PrimaryButton>
                    }
                  />
                </div>
              </>
            )}
          </div>
        </GlassCard>
      </div>

      {/* 4. Recent Activity */}
      <GlassCard as="section" className="p-6" delay={0.24}>
        <SectionHeader
          title="Recent Activity"
          subtitle="Your latest interview sessions, scores, and evaluation status"
          action={
            <Link
              to="/interviews/history"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#32C5F4] hover:underline"
            >
              <span>View Full History</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
          className="mb-5"
        />

        {isLoading ? (
          <LoadingSkeleton variant="row" count={2} />
        ) : recentSessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#F4F6FF]/8 text-xs uppercase tracking-wider text-[#9BA7C0]">
                  {RECENT_ACTIVITY_COLUMNS.map((col) => (
                    <th key={col} className="pb-3 pr-4 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F6FF]/6">
                {recentSessions.map((session) => (
                  <tr key={session.interviewId}>
                    <td className="py-3.5 pr-4 font-medium text-[#F4F6FF]">
                      <Link
                        to={`/interviews/${session.interviewId}/report`}
                        className="hover:text-[#32C5F4] hover:underline"
                      >
                        {session.interviewType} Interview
                      </Link>
                    </td>
                    <td className="py-3.5 pr-4 text-[#9BA7C0]">
                      {session.role}
                    </td>
                    <td className="py-3.5 pr-4 text-[#9BA7C0]">
                      {new Date(session.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-[#32C5F4]">
                      {session.averageScore !== null
                        ? `${session.averageScore}/100`
                        : '—'}
                    </td>
                    <td className="py-3.5">
                      <StatusBadge
                        variant={
                          session.completionStatus === 'complete'
                            ? 'success'
                            : 'warning'
                        }
                        label={session.completionStatus.replace('_', ' ')}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="hidden grid-cols-5 gap-4 border-b border-[#F4F6FF]/8 px-4 pb-2.5 text-xs font-medium uppercase tracking-wider text-[#9BA7C0] sm:grid">
              {RECENT_ACTIVITY_COLUMNS.map((col) => (
                <span key={col}>{col}</span>
              ))}
            </div>
            <EmptyState
              icon={History}
              title="No interview activity recorded yet"
              description="Once you complete an interview, its title, target role, date, score, and evaluation status will appear here."
              action={
                <PrimaryButton to="/interview/setup">
                  Start Your First Interview
                </PrimaryButton>
              }
            />
          </div>
        )}
      </GlassCard>

      {/* 5. Recommended Practice & Quick Tools */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard as="section" className="p-6 lg:col-span-5" delay={0.26}>
          <SectionHeader
            title="Recommended Practice Focus"
            subtitle="Based strictly on your actual saved evaluation metrics"
            badge={
              <StatusBadge
                variant={weakestArea ? 'warning' : 'planned'}
                label={weakestArea ? `Focus: ${weakestArea.label}` : 'Awaiting Evaluations'}
              />
            }
            className="mb-4"
          />
          {weakestArea ? (
            <div className="space-y-3 rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
                <Compass className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Priority Dimension: {weakestArea.label}</span>
              </div>
              <p className="text-xs leading-relaxed text-[#9BA7C0]">
                Your lowest current dimension average is{' '}
                <strong className="text-[#32C5F4]">
                  {weakestArea.averageScore}%
                </strong>
                . Open AI Copilot to review tailored learning goals or run a focused drill.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <PrimaryButton to="/copilot">Open AI Copilot Plan</PrimaryButton>
                <SecondaryButton to="/analytics">View Full Analytics</SecondaryButton>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#F4F6FF]/12 bg-[#10182B]/50 p-4 text-xs leading-relaxed text-[#9BA7C0]">
              Complete and evaluate an interview answer to unlock score-driven practice
              priorities, or explore the{' '}
              <Link to="/demo" className="font-semibold text-[#32C5F4] hover:underline">
                Hackathon Demo Mode
              </Link>{' '}
              for a guided preview.
            </div>
          )}
        </GlassCard>

        <GlassCard as="section" className="p-6 lg:col-span-7" delay={0.28}>
          <SectionHeader
            title="Quick Studio Navigation"
            subtitle="Jump directly into coaching tools"
            className="mb-4"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QUICK_TOOLS.map((tool) => {
              const ToolIcon = tool.icon
              return (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="group flex items-start gap-3 rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-4 transition hover:border-[#8157F5]/45 hover:bg-[#1B2540]"
                >
                  <ToolIcon className={`mt-0.5 h-5 w-5 shrink-0 ${tool.tone}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F4F6FF] group-hover:text-[#32C5F4]">
                      {tool.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#9BA7C0]">
                      {tool.description}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </GlassCard>
      </div>

      {/* 6. Interview Categories */}
      <section aria-labelledby="categories-heading">
        <SectionHeader
          title="Interview Categories"
          subtitle="Select a specialized track to configure your upcoming interview session"
          className="mb-4"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {INTERVIEW_CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon
            return (
              <motion.div
                key={cat.slug}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.05 * idx }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.99 }}
                className="flex"
              >
                <Link
                  to={`/interview/setup?category=${cat.slug}`}
                  className="group glass-surface flex w-full flex-col justify-between rounded-2xl border border-[#F4F6FF]/8 p-5 transition-all duration-200 hover:border-[#8157F5]/45 hover:bg-[#1B2540]/85 focus-visible:outline-2 focus-visible:outline-[#32C5F4]"
                >
                  <div>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${cat.accent} ring-1 ring-[#F4F6FF]/10 transition-transform duration-200 group-hover:scale-105`}
                    >
                      <Icon
                        className={`h-5 w-5 ${cat.iconColor}`}
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-[#F4F6FF] group-hover:text-[#32C5F4]">
                      {cat.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
                      {cat.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#F4F6FF]/8 pt-3 text-xs font-medium text-[#9BA7C0] group-hover:text-[#F4F6FF]">
                    <span>Setup track</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 text-[#32C5F4] transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
