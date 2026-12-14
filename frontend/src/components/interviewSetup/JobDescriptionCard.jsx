import { FileEdit, Trash2 } from 'lucide-react'
import { MAX_JOB_DESCRIPTION_CHARS } from '../../features/interviewSetup/constants'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'

export function JobDescriptionCard({ value, error, onChange }) {
  const length = value.length
  const nearLimit = length > MAX_JOB_DESCRIPTION_CHARS * 0.9

  return (
    <GlassCard as="section" className="p-5 sm:p-6" delay={0.2}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeader
          title="6. Job Description (Optional)"
          subtitle="Paste key responsibilities or tech requirements to document session context"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-1.5 text-xs font-medium text-[#9BA7C0] transition hover:border-[#EF4444]/40 hover:text-[#F4F6FF]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="job-description-input" className="sr-only">
          Job description
        </label>
        <textarea
          id="job-description-input"
          rows={5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Example: Looking for a MERN Stack engineer experienced in REST APIs, MongoDB indexing, React hooks, and system scalability..."
          aria-invalid={Boolean(error)}
          aria-describedby="job-description-meta"
          className={`w-full resize-y rounded-2xl border bg-[#10182B] p-4 text-sm leading-relaxed text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:outline-none ${
            error
              ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
              : 'border-[#F4F6FF]/12 focus:border-[#32C5F4]'
          }`}
        />

        <div
          id="job-description-meta"
          className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          {error ? (
            <span role="alert" className="font-medium text-[#EF4444]">
              {error}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#9BA7C0]">
              <FileEdit className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
              Optional context saved with your validated session configuration
            </span>
          )}
          <span
            className={`font-mono ${
              error
                ? 'text-[#EF4444]'
                : nearLimit
                  ? 'text-[#F59E0B]'
                  : 'text-[#9BA7C0]'
            }`}
          >
            {length.toLocaleString()} / {MAX_JOB_DESCRIPTION_CHARS.toLocaleString()}
          </span>
        </div>
      </div>
    </GlassCard>
  )
}
