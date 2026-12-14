import { RefreshCw } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { SectionCard } from '../components/ui/SectionCard'
import { StatusBadge } from '../components/ui/StatusBadge'

function JsonPanel({ title, endpoint, probe }) {
  const ok = Boolean(probe?.ok)
  const code = probe?.statusCode

  return (
    <SectionCard
      title={title}
      subtitle={endpoint}
      action={
        <StatusBadge
          variant={ok ? 'online' : code === 503 ? 'degraded' : 'offline'}
          label={probe ? `HTTP ${code || 'ERR'} · ${probe.latencyMs} ms` : 'Loading'}
        />
      }
    >
      {probe?.error && !probe?.data ? (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-4 text-xs text-rose-200">
          Request failed: {probe.error}
        </div>
      ) : (
        <pre className="max-h-80 overflow-auto rounded-xl border border-[#F4F6FF]/8 bg-[#0B1020] p-4 font-mono text-xs leading-relaxed text-[#F4F6FF]">
          {JSON.stringify(probe?.data ?? { status: 'awaiting probe' }, null, 2)}
        </pre>
      )}
    </SectionCard>
  )
}

export function SystemHealthPage() {
  const { snapshot, refreshStatus, isRefreshing } = useOutletContext()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F4F6FF]/8 bg-[#151D32]/80 px-5 py-4">
        <div>
          <p className="text-sm font-medium text-[#F4F6FF]">
            Live Endpoint Inspector
          </p>
          <p className="text-xs text-slate-400">
            Last probed:{' '}
            {snapshot?.checkedAt
              ? new Date(snapshot.checkedAt).toLocaleString()
              : 'Not yet checked'}
          </p>
        </div>
        <button
          type="button"
          onClick={refreshStatus}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-xl bg-[#8157F5] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing...' : 'Re-run All Probes'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <JsonPanel
          title="API Metadata"
          endpoint="GET /api"
          probe={snapshot?.apiInfo}
        />
        <JsonPanel
          title="Service Health"
          endpoint="GET /api/health"
          probe={snapshot?.apiHealth}
        />
        <JsonPanel
          title="Database Health"
          endpoint="GET /api/health/database"
          probe={snapshot?.dbHealth}
        />
        <JsonPanel
          title="AI Provider Health"
          endpoint="GET /api/health/ai"
          probe={snapshot?.aiHealth}
        />
      </div>
    </div>
  )
}
