import { motion, useReducedMotion } from 'framer-motion'
import { Gauge, Info } from 'lucide-react'
import { classifyWpm } from '../../features/voiceCoach/voiceMetrics'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

const SPEED_RANGES = [
  { label: '< 100', desc: 'Slow' },
  { label: '100-130', desc: 'Moderate-slow' },
  { label: '130-170', desc: 'Comfortable' },
  { label: '170-190', desc: 'Fast' },
  { label: '> 190', desc: 'Very fast' },
]

export function SpeakingSpeedGauge({
  wpm = 0,
  wpmVariation = 0,
  totalWords = 0,
  speakingDurationSeconds = 0,
}) {
  const shouldReduceMotion = useReducedMotion()
  const classification = classifyWpm(wpm)

  const clampedWpm = Math.min(240, Math.max(0, wpm))
  const progress = clampedWpm / 240
  const radius = 56
  const arcLength = Math.PI * radius
  const dashOffset = arcLength * (1 - progress)

  const strokeColor =
    classification.tone === 'success'
      ? '#22C5F4'
      : classification.tone === 'isolated'
        ? '#32C5F4'
        : classification.tone === 'warning'
          ? '#F59E0B'
          : classification.tone === 'danger'
            ? '#EF4444'
            : '#8157F5'

  return (
    <GlassCard className="p-5 sm:p-6">
      <SectionHeader
        title="Speaking Speed Gauge"
        subtitle="Indicative pacing estimate (130–170 WPM recommended range)"
        badge={
          <StatusBadge
            variant={classification.tone}
            label={classification.label}
          />
        }
        className="mb-4"
      />

      <div className="flex flex-col items-center rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-5">
        <div className="relative flex h-32 w-52 items-end justify-center">
          <svg
            viewBox="0 0 140 82"
            className="h-full w-full overflow-visible"
            aria-label={`Speaking speed ${wpm} words per minute (${classification.label})`}
          >
            <path
              d="M 14 70 A 56 56 0 0 1 126 70"
              fill="none"
              stroke="rgba(244,246,255,0.1)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <motion.path
              d="M 14 70 A 56 56 0 0 1 126 70"
              fill="none"
              stroke={strokeColor === '#22C5F4' ? '#22C5EE' : strokeColor}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              initial={
                shouldReduceMotion
                  ? { strokeDashoffset: dashOffset }
                  : { strokeDashoffset: arcLength }
              }
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>

          <div className="absolute bottom-1 flex flex-col items-center text-center">
            <span className="font-mono text-3xl font-bold text-[#F4F6FF]">
              {Math.round(wpm)}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#9BA7C0]">
              WPM
            </span>
          </div>
        </div>

        <div className="mt-4 grid w-full grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-xl bg-[#0B1020] px-2.5 py-2">
            <span className="block text-[10px] text-[#9BA7C0]">Words</span>
            <span className="font-mono font-semibold text-[#F4F6FF]">
              {totalWords}
            </span>
          </div>
          <div className="rounded-xl bg-[#0B1020] px-2.5 py-2">
            <span className="block text-[10px] text-[#9BA7C0]">Speaking</span>
            <span className="font-mono font-semibold text-[#32C5F4]">
              {speakingDurationSeconds}s
            </span>
          </div>
          <div className="rounded-xl bg-[#0B1020] px-2.5 py-2">
            <span className="block text-[10px] text-[#9BA7C0]">Variation</span>
            <span className="font-mono font-semibold text-[#D6C7FF]">
              ±{wpmVariation}
            </span>
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-[#9BA7C0]">
          {classification.tip}
        </p>
      </div>

      {/* Indicative Range Legend */}
      <div className="mt-4 grid grid-cols-5 gap-1.5 text-center">
        {SPEED_RANGES.map((r) => (
          <div
            key={r.desc}
            className="rounded-lg border border-[#F4F6FF]/8 bg-[#10182B]/70 px-1.5 py-1.5"
          >
            <span className="block font-mono text-[10px] font-semibold text-[#32C5F4]">
              {r.label}
            </span>
            <span className="block truncate text-[10px] text-[#9BA7C0]">
              {r.desc}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] text-[#9BA7C0]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8157F5]" aria-hidden="true" />
        <span>
          <Gauge className="mr-1 inline h-3 w-3 text-[#32C5F4]" aria-hidden="true" />
          Coaching guidelines only — comfortable speaking speed varies by
          context and technical complexity.
        </span>
      </p>
    </GlassCard>
  )
}
