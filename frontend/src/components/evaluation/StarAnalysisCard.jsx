import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

const STAR_ITEMS = [
  { key: 'situation', label: 'Situation' },
  { key: 'task', label: 'Task' },
  { key: 'action', label: 'Action' },
  { key: 'result', label: 'Result' },
]

function mapStarBadgeVariant(status) {
  if (status === 'Present') return 'success'
  if (status === 'Weak') return 'warning'
  return 'danger'
}

export function StarAnalysisCard({ starAnalysis }) {
  if (!starAnalysis) return null

  return (
    <GlassCard className="p-5 sm:p-6">
      <SectionHeader
        title="STAR Method Analysis"
        subtitle="Behavioural storytelling check across Situation, Task, Action, and Result"
        badge={<StatusBadge variant="active" label="Behavioural Track" />}
        className="mb-4"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {STAR_ITEMS.map(({ key, label }) => {
          const item = starAnalysis[key] || {
            status: 'Missing',
            explanation: 'No assessment available.',
          }
          return (
            <div
              key={key}
              className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#F4F6FF]">
                  {label}
                </span>
                <StatusBadge
                  variant={mapStarBadgeVariant(item.status)}
                  label={item.status}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#9BA7C0]">
                {item.explanation}
              </p>
            </div>
          )
        })}
      </div>
    </GlassCard>
  )
}
