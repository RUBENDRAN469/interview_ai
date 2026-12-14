import { ArrowRight, BookOpen } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GlassCard } from '../components/ui/GlassCard'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'

const LIBRARY_TRACKS = [
  {
    id: 'sys-design-1',
    category: 'System Design',
    slug: 'system-design',
    title: 'Distributed Rate Limiter & API Gateway Design',
    focus: 'Token bucket, Redis clustering, latency budgets',
  },
  {
    id: 'coding-1',
    category: 'Coding',
    slug: 'coding',
    title: 'Sliding Window & Graph Traversal Patterns',
    focus: 'Time/space complexity justification and edge cases',
  },
  {
    id: 'tech-1',
    category: 'Technical',
    slug: 'technical',
    title: 'Node.js Event Loop, Indexing & ACID Transactions',
    focus: 'Runtime internals and query optimization',
  },
  {
    id: 'behav-1',
    category: 'Behavioural',
    slug: 'behavioural',
    title: 'High-Stakes Incident Ownership (STAR Method)',
    focus: 'Root cause clarity, trade-offs, and cross-team alignment',
  },
  {
    id: 'hr-1',
    category: 'HR',
    slug: 'hr',
    title: 'Role Alignment & Career Trajectory Narrative',
    focus: 'Motivation, collaboration, and growth goals',
  },
]

const FILTERS = ['All', 'Technical', 'Coding', 'System Design', 'Behavioural', 'HR']

export function PracticeLibraryPage() {
  const [filter, setFilter] = useState('All')

  const visibleTracks =
    filter === 'All'
      ? LIBRARY_TRACKS
      : LIBRARY_TRACKS.filter((item) => item.category === filter)

  return (
    <div className="space-y-6">
      <GlassCard className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F6FF]/8 pb-5">
          <SectionHeader
            title="Practice Library"
            subtitle="Curated interview preparation tracks ready to launch in Interview Setup or Speaking Coach."
            badge={<StatusBadge variant="active" label="Ready to Practice" />}
          />
          <PrimaryButton to="/interview/setup">
            <span>Open Interview Setup</span>
          </PrimaryButton>
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter library tracks">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              aria-pressed={filter === item}
              className={`min-h-[36px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition ${
                filter === item
                  ? 'border-[#8157F5] bg-[#8157F5]/20 text-[#F4F6FF]'
                  : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleTracks.map((track) => (
            <div
              key={track.id}
              className="flex flex-col justify-between rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#32C5F4]">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {track.category}
                  </span>
                  <StatusBadge variant="active" label="Interactive" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#F4F6FF] sm:text-base">
                  {track.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
                  Focus: {track.focus}
                </p>
              </div>

              <div className="mt-4 border-t border-[#F4F6FF]/8 pt-3">
                <Link
                  to={`/interview/setup?category=${track.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#32C5F4] hover:underline"
                >
                  <span>Select in Interview Setup</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}
