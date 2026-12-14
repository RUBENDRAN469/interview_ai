import { Info, MessageSquareWarning } from 'lucide-react'
import { segmentTranscriptWithFillers } from '../../features/voiceCoach/voiceMetrics'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function FillerWordAnalyticsCard({
  transcript = '',
  totalWords = 0,
  totalFillerCount = 0,
  fillerFrequencyPer100Words = 0,
  fillerBreakdown = [],
}) {
  const segments = segmentTranscriptWithFillers(transcript)

  return (
    <GlassCard className="p-5 sm:p-6">
      <SectionHeader
        title="Filler Word Analytics"
        subtitle="Counts common filler words and phrases from recognized or edited text"
        badge={
          <StatusBadge
            variant={
              totalWords === 0
                ? 'planned'
                : fillerFrequencyPer100Words <= 3
                  ? 'success'
                  : 'warning'
            }
            label={`${fillerFrequencyPer100Words} / 100 words`}
          />
        }
        className="mb-4"
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Total Fillers
          </span>
          <span className="mt-1 block font-mono text-xl font-bold text-[#F59E0B]">
            {totalFillerCount}
          </span>
        </div>
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Per 100 Words
          </span>
          <span className="mt-1 block font-mono text-xl font-bold text-[#32C5F4]">
            {fillerFrequencyPer100Words}
          </span>
        </div>
        <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-3">
          <span className="block text-[10px] uppercase tracking-wider text-[#9BA7C0]">
            Total Words
          </span>
          <span className="mt-1 block font-mono text-xl font-bold text-[#F4F6FF]">
            {totalWords}
          </span>
        </div>
      </div>

      {/* Individual Filler Breakdown */}
      <div className="mt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]">
          Individual Filler Breakdown
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {fillerBreakdown.map((item) => (
            <div
              key={item.phrase}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                item.count > 0
                  ? 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F4F6FF]'
                  : 'border-[#F4F6FF]/8 bg-[#10182B]/70 text-[#9BA7C0]'
              }`}
            >
              <span className="font-medium">“{item.phrase}”</span>
              <span className="font-mono font-bold text-[#F59E0B]">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Highlighted Transcript Preview */}
      <div className="mt-4 rounded-xl border border-[#F4F6FF]/8 bg-[#0B1020] p-4">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]">
          <MessageSquareWarning className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
          <span>Highlighted Transcript Preview</span>
        </p>
        <div className="mt-2 max-h-36 overflow-y-auto text-xs leading-relaxed text-[#F4F6FF]">
          {segments.length > 0 ? (
            segments.map((seg, idx) =>
              seg.isFiller ? (
                <mark
                  key={idx}
                  className="mx-0.5 rounded bg-[#F59E0B]/25 px-1 py-0.5 font-semibold text-[#F59E0B]"
                >
                  {seg.text}
                </mark>
              ) : (
                <span key={idx}>{seg.text}</span>
              )
            )
          ) : (
            <span className="text-[#9BA7C0]">
              Transcript highlights appear here once speech or text is captured.
            </span>
          )}
        </div>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] text-[#9BA7C0]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#32C5F4]" aria-hidden="true" />
        <span>
          Detection depends on browser speech recognition accuracy. You can edit
          the transcript directly to fix misheard words.
        </span>
      </p>
    </GlassCard>
  )
}
