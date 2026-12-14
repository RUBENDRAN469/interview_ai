import { Info, PauseCircle } from 'lucide-react'
import { DEFAULT_PAUSE_THRESHOLDS } from '../../features/voiceCoach/voiceMetrics'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function PauseTimelineCard({
  totalDurationSeconds = 0,
  speakingDurationSeconds = 0,
  silenceDurationSeconds = 0,
  significantPauses = 0,
  longPauses = 0,
  averagePauseDurationSeconds = 0,
  pauseTimeline = [],
  thresholds = DEFAULT_PAUSE_THRESHOLDS,
}) {
  const safeTotal = Math.max(
    0.1,
    totalDurationSeconds || speakingDurationSeconds + silenceDurationSeconds
  )

  return (
    <GlassCard className="p-5 sm:p-6">
      <SectionHeader
        title="Pause & Silence Timeline"
        subtitle="Speaking vs silence intervals estimated via Web Audio volume thresholds"
        badge={
          <StatusBadge
            variant={longPauses > 0 ? 'warning' : 'isolated'}
            label={`${significantPauses} Significant Pause${significantPauses === 1 ? '' : 's'}`}
          />
        }
        className="mb-4"
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Speaking Time
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-[#32C5F4]">
            {speakingDurationSeconds}s
          </span>
        </div>
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Silence Time
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-[#9BA7C0]">
            {silenceDurationSeconds}s
          </span>
        </div>
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Long Pauses
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-[#F59E0B]">
            {longPauses}
          </span>
        </div>
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3 text-center">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Avg Pause
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-[#F4F6FF]">
            {averagePauseDurationSeconds}s
          </span>
        </div>
      </div>

      {/* Visual Speaking / Silence Timeline */}
      <div className="mt-5 rounded-xl border border-[#F4F6FF]/8 bg-[#0B1020] p-4">
        <div className="flex items-center justify-between text-[11px] text-[#9BA7C0]">
          <span className="flex items-center gap-1.5 font-semibold text-[#F4F6FF]">
            <PauseCircle className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
            <span>Session Activity Timeline</span>
          </span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#32C5F4]" />
              Speaking
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]/70" />
              Significant Pause
            </span>
          </div>
        </div>

        <div
          className="mt-3 flex h-8 w-full overflow-hidden rounded-lg border border-[#F4F6FF]/10 bg-[#10182B]"
          role="img"
          aria-label={`Timeline showing ${speakingDurationSeconds}s speaking and ${silenceDurationSeconds}s silence`}
        >
          {pauseTimeline.length > 0 ? (
            pauseTimeline.map((seg, idx) => {
              const segSec = Math.max(0.05, seg.endSec - seg.startSec)
              const widthPct = Math.max(1.5, (segSec / safeTotal) * 100)
              const colorClass =
                seg.type === 'speaking'
                  ? 'bg-gradient-to-r from-[#8157F5] to-[#32C5F4]'
                  : seg.isLongPause
                    ? 'bg-[#EF4444]/70'
                    : seg.isSignificantPause
                      ? 'bg-[#F59E0B]/70'
                      : 'bg-[#1B2540]'

              return (
                <div
                  key={idx}
                  style={{ width: `${widthPct}%` }}
                  title={`${seg.type} (${seg.startSec}s - ${seg.endSec}s, ${Math.round(seg.durationMs)}ms)`}
                  className={`h-full border-r border-[#0B1020]/50 ${colorClass}`}
                />
              )
            })
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[11px] text-[#9BA7C0]">
              Record with microphone active to capture speaking and pause
              intervals.
            </div>
          )}
        </div>
      </div>

      {/* Documented Thresholds & Natural Pause Note */}
      <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-[#9BA7C0]">
        <span className="rounded-lg border border-[#F4F6FF]/8 bg-[#10182B] px-2.5 py-1">
          Silence threshold: {thresholds.silenceVolumeThreshold}
        </span>
        <span className="rounded-lg border border-[#F4F6FF]/8 bg-[#10182B] px-2.5 py-1">
          Significant pause: ≥ {(thresholds.significantPauseMinMs / 1000).toFixed(1)}s
        </span>
        <span className="rounded-lg border border-[#F4F6FF]/8 bg-[#10182B] px-2.5 py-1">
          Long pause: ≥ {(thresholds.longPauseMinMs / 1000).toFixed(1)}s
        </span>
      </div>

      <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-[#9BA7C0]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8157F5]" aria-hidden="true" />
        <span>
          Natural pauses help structure complex explanations and are not treated
          as mistakes.
        </span>
      </p>
    </GlassCard>
  )
}
