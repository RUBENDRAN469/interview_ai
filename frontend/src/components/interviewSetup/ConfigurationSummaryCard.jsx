import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import {
  formatFileSize,
  resolveEffectiveRole,
} from '../../features/interviewSetup/validation'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { StatusBadge } from '../ui/StatusBadge'

export function ConfigurationSummaryCard({
  state,
  validation,
  isSubmitting,
  apiError,
  onSubmit,
  onReset,
}) {
  const effectiveRole = resolveEffectiveRole(state)
  const validationMessages = Object.values(validation.errors)

  const summaryRows = [
    {
      label: 'Target Role',
      value: effectiveRole || 'Custom role required',
      invalid: Boolean(validation.errors.role || validation.errors.customRole),
    },
    { label: 'Experience', value: state.experience },
    { label: 'Interview Type', value: `${state.interviewType} Interview` },
    { label: 'Difficulty', value: state.difficulty },
    { label: 'Duration', value: `${state.duration} minutes` },
    { label: 'Questions', value: `${state.questionCount} questions` },
    { label: 'Language', value: state.language },
    { label: 'Personality', value: state.personality },
    {
      label: 'Resume',
      value: state.resume
        ? `${state.resume.fileName} (${formatFileSize(state.resume.fileSizeBytes)})`
        : 'Not attached',
    },
    {
      label: 'Job Description',
      value: state.jobDescription.trim()
        ? `Provided (${state.jobDescription.trim().length} chars)`
        : 'Optional · Empty',
    },
  ]

  return (
    <GlassCard className="p-5 sm:p-6 lg:sticky lg:top-24">
      <div className="flex items-center justify-between gap-2 border-b border-[#F4F6FF]/8 pb-4">
        <div>
          <h2 className="text-base font-semibold text-[#F4F6FF] sm:text-lg">
            Configuration Summary
          </h2>
          <p className="mt-0.5 text-xs text-[#9BA7C0]">
            Updates live as you customize
          </p>
        </div>
        <StatusBadge
          variant={validation.isValid ? 'success' : 'warning'}
          label={validation.isValid ? 'Ready' : 'Needs Input'}
        />
      </div>

      <dl className="mt-4 space-y-2.5">
        {summaryRows.map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-3 rounded-xl bg-[#10182B]/70 px-3.5 py-2.5 text-xs"
          >
            <dt className="shrink-0 font-medium text-[#9BA7C0]">{row.label}</dt>
            <dd
              className={`min-w-0 truncate text-right font-semibold ${
                row.invalid ? 'text-[#EF4444]' : 'text-[#F4F6FF]'
              }`}
              title={row.value}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Validation feedback */}
      {!validation.isValid && validationMessages.length > 0 && (
        <div
          role="alert"
          className="mt-4 space-y-1 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-xs text-[#F59E0B]"
        >
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Complete required fields before continuing:</span>
          </p>
          <ul className="list-disc space-y-0.5 pl-5 text-[11px]">
            {validationMessages.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Backend API Error */}
      {apiError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 p-3.5 text-xs text-[#EF4444]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Continue CTA */}
      <div className="mt-5 space-y-2.5">
        <PrimaryButton
          onClick={onSubmit}
          disabled={!validation.isValid || isSubmitting}
          className="w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Validating Configuration...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Continue to Interview</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </PrimaryButton>

        <button
          type="button"
          onClick={onReset}
          disabled={isSubmitting}
          className="inline-flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#F4F6FF]/10 bg-[#10182B] px-3 py-2 text-xs font-medium text-[#9BA7C0] transition hover:border-[#F4F6FF]/20 hover:text-[#F4F6FF]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Defaults</span>
        </button>
      </div>
    </GlassCard>
  )
}
