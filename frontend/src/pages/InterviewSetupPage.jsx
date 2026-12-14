import { ArrowLeft, CheckCircle2, SlidersHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ConfigurationSummaryCard } from '../components/interviewSetup/ConfigurationSummaryCard'
import { DifficultyAndPreferencesCard } from '../components/interviewSetup/DifficultyAndPreferencesCard'
import { ExperienceSelectorCard } from '../components/interviewSetup/ExperienceSelectorCard'
import { InterviewTypeSelectorCard } from '../components/interviewSetup/InterviewTypeSelectorCard'
import { JobDescriptionCard } from '../components/interviewSetup/JobDescriptionCard'
import { ResumeUploadCard } from '../components/interviewSetup/ResumeUploadCard'
import { RoleSelectorCard } from '../components/interviewSetup/RoleSelectorCard'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  DEFAULT_SETUP_STATE,
  categorySlugToType,
} from '../features/interviewSetup/constants'
import {
  loadDraftConfig,
  loadResumeAnalysisSession,
  saveActiveConfiguration,
  saveDraftConfig,
} from '../features/interviewSetup/storage'
import {
  buildConfigurationPayload,
  validateSetupState,
} from '../features/interviewSetup/validation'
import { submitInterviewConfiguration } from '../services/interviewService'

export function InterviewSetupPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const categoryParam = searchParams.get('category')

  const [state, setState] = useState(() =>
    loadDraftConfig(categorySlugToType(categoryParam))
  )
  const [linkedResumeAnalysis] = useState(() => loadResumeAnalysisSession())
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState(null)

  useEffect(() => {
    saveDraftConfig(state)
  }, [state])

  const validation = useMemo(() => validateSetupState(state), [state])

  function updateField(field, value) {
    setApiError(null)
    setState((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  function handleReset() {
    setApiError(null)
    setState({ ...DEFAULT_SETUP_STATE })
  }

  async function handleContinue() {
    if (!validation.isValid || isSubmitting) return
    setApiError(null)
    setIsSubmitting(true)

    const payload = buildConfigurationPayload(state)
    const response = await submitInterviewConfiguration(payload)

    setIsSubmitting(false)

    if (!response.ok) {
      setApiError(response.error)
      return
    }

    saveActiveConfiguration({
      ...response.data,
      resumeAnalysisId: linkedResumeAnalysis?.analysisId || null,
      resumeAnalysis: linkedResumeAnalysis || null,
    })
    navigate('/interview/room', {
      state: {
        validatedSetup: {
          ...response.data,
          resumeAnalysisId: linkedResumeAnalysis?.analysisId || null,
          resumeAnalysis: linkedResumeAnalysis || null,
        },
      },
    })
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#8157F5]/25 bg-gradient-to-r from-[#151D32] via-[#10182B] to-[#151D32] px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#8157F5]/18 text-[#32C5F4]">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-bold tracking-tight text-[#F4F6FF] sm:text-xl">
              Smart Interview Configuration
            </h2>
            <StatusBadge variant="active" label="Configuration Engine" />
          </div>
          <p className="mt-1 text-xs text-[#9BA7C0] sm:text-sm">
            Customize role, seniority, round style, pacing, and optional context
            before entering the interview room.
          </p>
        </div>

        <SecondaryButton to="/">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Dashboard</span>
        </SecondaryButton>
      </div>

      {/* Linked Resume Analysis Notice */}
      {linkedResumeAnalysis && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-5 py-3 text-xs">
          <div className="flex items-center gap-2 text-[#F4F6FF]">
            <CheckCircle2 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>
              Analyzed resume linked:{' '}
              <strong>{linkedResumeAnalysis.fileMetadata?.fileName}</strong> (
              {linkedResumeAnalysis.extractedFacts?.technicalSkills?.length || 0}{' '}
              skills extracted)
            </span>
          </div>
          <SecondaryButton to="/resume-analyzer">
            <span>View Resume Analysis</span>
          </SecondaryButton>
        </div>
      )}

      {/* Main Responsive Multi-Column Flow */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <RoleSelectorCard
            selectedRolePreset={state.selectedRolePreset}
            customRole={state.customRole}
            error={validation.errors.customRole || validation.errors.role}
            onSelectPreset={(preset) => updateField('selectedRolePreset', preset)}
            onChangeCustomRole={(val) => updateField('customRole', val)}
          />

          <ExperienceSelectorCard
            value={state.experience}
            onChange={(val) => updateField('experience', val)}
          />

          <InterviewTypeSelectorCard
            value={state.interviewType}
            onChange={(val) => updateField('interviewType', val)}
          />

          <DifficultyAndPreferencesCard
            difficulty={state.difficulty}
            duration={state.duration}
            questionCount={state.questionCount}
            language={state.language}
            personality={state.personality}
            onChangeField={updateField}
          />

          <ResumeUploadCard
            resume={state.resume}
            onChangeResume={(metadata) => updateField('resume', metadata)}
          />

          <JobDescriptionCard
            value={state.jobDescription}
            error={validation.errors.jobDescription}
            onChange={(val) => updateField('jobDescription', val)}
          />
        </div>

        <aside
          aria-label="Live configuration summary"
          className="lg:col-span-4"
        >
          <ConfigurationSummaryCard
            state={state}
            validation={validation}
            isSubmitting={isSubmitting}
            apiError={apiError}
            onSubmit={handleContinue}
            onReset={handleReset}
          />
        </aside>
      </div>
    </div>
  )
}
