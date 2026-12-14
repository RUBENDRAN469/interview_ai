import { ArrowRight, History, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { EmptyState } from '../components/ui/EmptyState'
import { GlassCard } from '../components/ui/GlassCard'
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { fetchInterviewSessionsHistory } from '../services/evaluationService'

export function InterviewHistoryPage() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const applyHistoryResult = useCallback((res) => {
    setLoading(false)
    if (!res.ok) {
      setError(res.error?.message || 'Unable to load session history.')
      return
    }
    setError(null)
    setSessions(res.data?.sessions || [])
  }, [])

  const loadHistory = useCallback(async () => {
    const res = await fetchInterviewSessionsHistory()
    applyHistoryResult(res)
  }, [applyHistoryResult])

  useEffect(() => {
    let cancelled = false
    fetchInterviewSessionsHistory().then((res) => {
      if (!cancelled) {
        applyHistoryResult(res)
      }
    })
    return () => {
      cancelled = true
    }
  }, [applyHistoryResult])

  return (
    <GlassCard className="p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          title="Interview History"
          subtitle="Review submitted sessions, pending evaluations, and saved AI feedback"
          badge={<StatusBadge variant="isolated" label="Temporary Session Store" />}
        />
        <SecondaryButton
          onClick={() => {
            setLoading(true)
            loadHistory()
          }}
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
          <span>Refresh</span>
        </SecondaryButton>
      </div>

      {loading ? (
        <LoadingSkeleton variant="row" count={3} />
      ) : error ? (
        <EmptyState
          icon={History}
          title="Could not reach session history"
          description={error}
          action={<PrimaryButton to="/interview/setup">Configure New Interview</PrimaryButton>}
        />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={History}
          title="No interview sessions recorded yet"
          description="Submit answers in the Interview Room to view your real completed or pending evaluations here. No synthetic scores or history are fabricated."
          action={<PrimaryButton to="/interview/setup">Configure New Interview</PrimaryButton>}
          secondaryAction={<SecondaryButton to="/">Return to Dashboard</SecondaryButton>}
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.interviewId}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
                    {session.role} · {session.interviewType}
                  </h3>
                  <StatusBadge
                    variant={
                      session.pendingEvaluations === 0 ? 'success' : 'warning'
                    }
                    label={
                      session.pendingEvaluations === 0
                        ? `Evaluated (${session.evaluatedCount}/${session.answeredCount})`
                        : `${session.pendingEvaluations} Pending Evaluation`
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-[#9BA7C0]">
                  {session.experience} · {session.difficulty} · Updated{' '}
                  {new Date(session.updatedAt).toLocaleString()}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <div className="text-right">
                  <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
                    Avg Score
                  </span>
                  <span className="font-mono text-base font-bold text-[#32C5F4]">
                    {session.averageScore !== null
                      ? `${session.averageScore}/100`
                      : '—'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SecondaryButton
                    to={`/interviews/${session.interviewId}/evaluations`}
                  >
                    <span>Evaluations</span>
                  </SecondaryButton>
                  <PrimaryButton
                    to={`/interviews/${session.interviewId}/report`}
                  >
                    <span>Final Report</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </PrimaryButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  )
}
