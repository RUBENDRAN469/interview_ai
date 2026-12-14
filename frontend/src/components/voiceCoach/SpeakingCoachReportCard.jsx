import {
  CheckCircle2,
  Dumbbell,
  Lightbulb,
  Sparkles,
  Target,
} from 'lucide-react'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function SpeakingCoachReportCard({ session }) {
  if (!session?.results || !session?.coachReport) return null

  const { results, coachReport } = session

  return (
    <GlassCard className="p-5 sm:p-6">
      <SectionHeader
        title="Speaking Coach Report"
        subtitle={
          coachReport.label ||
          'Derived speaking summary without emotion, accent, or personality inference'
        }
        badge={
          <StatusBadge
            variant={coachReport.aiGenerated ? 'isolated' : 'active'}
            label={coachReport.aiGenerated ? 'AI-Assisted' : 'Rule-Based'}
          />
        }
        className="mb-5"
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] text-[#9BA7C0]">Avg Speed</span>
          <span className="mt-1 block font-mono text-sm font-bold text-[#32C5F4]">
            {results.wpm} WPM
          </span>
        </div>
        <div className="rounded-xl bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] text-[#9BA7C0]">Fillers</span>
          <span className="mt-1 block font-mono text-sm font-bold text-[#F59E0B]">
            {results.totalFillerCount}
          </span>
        </div>
        <div className="rounded-xl bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] text-[#9BA7C0]">Filler Rate</span>
          <span className="mt-1 block font-mono text-sm font-bold text-[#F4F6FF]">
            {results.fillerFrequencyPer100Words}/100w
          </span>
        </div>
        <div className="rounded-xl bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] text-[#9BA7C0]">Sig. Pauses</span>
          <span className="mt-1 block font-mono text-sm font-bold text-[#F4F6FF]">
            {results.significantPauses}
          </span>
        </div>
        <div className="rounded-xl bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] text-[#9BA7C0]">Avg Pause</span>
          <span className="mt-1 block font-mono text-sm font-bold text-[#F4F6FF]">
            {results.averagePauseDurationSeconds}s
          </span>
        </div>
        <div className="rounded-xl bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] text-[#9BA7C0]">Speaking Time</span>
          <span className="mt-1 block font-mono text-sm font-bold text-[#22C55E]">
            {results.speakingDurationSeconds}s
          </span>
        </div>
      </div>

      {/* Strengths, Improvements, Clarity */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#22C55E]">
            <CheckCircle2 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>Speaking Strengths</span>
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#F4F6FF]">
            {coachReport.strengths.length > 0 ? (
              coachReport.strengths.map((s, i) => <li key={i}>• {s}</li>)
            ) : (
              <li className="text-[#9BA7C0]">
                Record a longer spoken sample to highlight pacing strengths.
              </li>
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
            <Target className="h-4 w-4" aria-hidden="true" />
            <span>Improvement Suggestions</span>
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#F4F6FF]">
            {coachReport.improvementSuggestions.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#32C5F4]">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
            <span>Clarity Guidelines</span>
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
            {coachReport.claritySuggestions.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Exercise + Short Practice Plan */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#8157F5]/30 bg-gradient-to-br from-[#8157F5]/14 to-[#10182B] p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#D6C7FF]">
            <Dumbbell className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
            <span>Personalized Speaking Exercise</span>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#F4F6FF]">
            {coachReport.personalizedExercise}
          </p>
        </div>

        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#32C5F4]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Short Practice Plan</span>
          </p>
          <ul className="mt-2 space-y-1 text-xs text-[#9BA7C0]">
            {coachReport.shortPracticePlan.map((step, idx) => (
              <li key={idx}>• {step}</li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 text-[11px] text-[#9BA7C0]">
        {results.disclaimer}
      </p>
    </GlassCard>
  )
}
