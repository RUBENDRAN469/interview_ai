import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Compass,
  Loader2,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { matchResumeWithJob } from '../../services/resumeService'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function JobMatchPanel({ analysis, targetRole, onJobDescriptionSaved }) {
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [matchResult, setMatchResult] = useState(null)

  async function handleMatch() {
    if (jobDescription.trim().length < 20) {
      setError('Paste at least 20 characters of a job description to analyze skill alignment.')
      return
    }
    setError(null)
    setLoading(true)

    const res = await matchResumeWithJob({
      analysisId: analysis?.analysisId,
      resumeFacts: analysis?.extractedFacts,
      jobDescription: jobDescription.trim(),
      targetRole,
    })

    setLoading(false)
    if (!res.ok) {
      setError(res.error?.message || 'Job description matching failed.')
      return
    }

    setMatchResult(res.data)
    onJobDescriptionSaved?.(jobDescription.trim())
  }

  return (
    <GlassCard className="p-6">
      <SectionHeader
        title="Job Description Matching"
        subtitle="Compare your extracted resume skills against target job requirements"
        badge={<StatusBadge variant="isolated" label="Skill Alignment" />}
        className="mb-4"
      />

      <label htmlFor="jd-match-textarea" className="sr-only">
        Paste job description
      </label>
      <textarea
        id="jd-match-textarea"
        rows={5}
        value={jobDescription}
        onChange={(e) => {
          setError(null)
          setJobDescription(e.target.value)
        }}
        placeholder="Paste the job description here (required skills, preferred tech stack, experience level, responsibilities)..."
        className="w-full resize-y rounded-2xl border border-[#F4F6FF]/12 bg-[#0B1020] p-4 text-sm leading-relaxed text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:border-[#32C5F4] focus:outline-none"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#9BA7C0]">
          {jobDescription.length} / 6,000 characters
        </span>
        <div className="flex items-center gap-2.5">
          {jobDescription && (
            <SecondaryButton
              onClick={() => {
                setJobDescription('')
                setMatchResult(null)
                setError(null)
              }}
            >
              Clear JD
            </SecondaryButton>
          )}
          <PrimaryButton onClick={handleMatch} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Matching...</span>
              </>
            ) : (
              <>
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                <span>Match Job Description</span>
              </>
            )}
          </PrimaryButton>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-3.5 py-2.5 text-xs text-[#EF4444]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {matchResult && (
        <div className="mt-6 space-y-5 border-t border-[#F4F6FF]/8 pt-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Matched */}
            <div className="rounded-xl border border-[#22C55E]/25 bg-[#10182B] p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#22C55E]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Matched Skills ({matchResult.matchedSkills.length})</span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {matchResult.matchedSkills.length > 0 ? (
                  matchResult.matchedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/12 px-2.5 py-1 text-xs font-medium text-[#22C55E]"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#9BA7C0]">No direct keyword matches.</span>
                )}
              </div>
            </div>

            {/* Partially Matched */}
            <div className="rounded-xl border border-[#F59E0B]/25 bg-[#10182B] p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#F59E0B]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  Partially Matched ({matchResult.partiallyMatchedSkills.length})
                </span>
              </p>
              <div className="mt-2.5 space-y-1.5">
                {matchResult.partiallyMatchedSkills.length > 0 ? (
                  matchResult.partiallyMatchedSkills.map((item) => (
                    <div
                      key={item.skill}
                      className="rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/10 px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-[#F4F6FF]">
                        {item.skill}
                      </span>{' '}
                      <span className="text-[#9BA7C0]">
                        (via {item.relatedResumeSkills.join(', ')})
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-[#9BA7C0]">None identified.</span>
                )}
              </div>
            </div>

            {/* Missing */}
            <div className="rounded-xl border border-[#EF4444]/25 bg-[#10182B] p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#EF4444]">
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>Missing Skills ({matchResult.missingSkills.length})</span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {matchResult.missingSkills.length > 0 ? (
                  matchResult.missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/12 px-2.5 py-1 text-xs font-medium text-[#EF4444]"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#22C55E]">
                    All detected JD skills appear on your resume.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Prep Topics + Expectations */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#32C5F4]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Suggested Preparation Topics</span>
              </p>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#F4F6FF]">
                {matchResult.suggestedPreparationTopics.map((topic, idx) => (
                  <li key={idx}>• {topic}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <p className="text-xs font-semibold text-[#D6C7FF]">
                Extracted JD Expectations & Responsibilities
              </p>
              <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
                {[
                  ...matchResult.experienceExpectations,
                  ...matchResult.responsibilities,
                ]
                  .slice(0, 5)
                  .map((line, idx) => (
                    <li key={idx}>• {line}</li>
                  ))}
                {matchResult.experienceExpectations.length === 0 &&
                  matchResult.responsibilities.length === 0 && (
                    <li>No explicit bulleted responsibilities detected.</li>
                  )}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-[#9BA7C0]">
            {matchResult.advisoryDisclaimer}
          </p>
        </div>
      )}
    </GlassCard>
  )
}
