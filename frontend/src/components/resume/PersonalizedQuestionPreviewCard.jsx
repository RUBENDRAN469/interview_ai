import { AlertTriangle, Loader2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_TYPES,
  LANGUAGE_OPTIONS,
  PERSONALITY_OPTIONS,
} from '../../features/interviewSetup/constants'
import { generatePersonalizedQuestionsRequest } from '../../services/questionService'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function PersonalizedQuestionPreviewCard({
  analysis,
  targetRole,
  jobDescription,
}) {
  const [interviewType, setInterviewType] = useState('Mixed')
  const [difficulty, setDifficulty] = useState('Medium')
  const [language, setLanguage] = useState('English')
  const [personality, setPersonality] = useState('Professional Recruiter')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  async function handleGenerate() {
    setError(null)
    setLoading(true)

    const res = await generatePersonalizedQuestionsRequest({
      role: targetRole || 'Full Stack Developer',
      experience: 'Intermediate',
      interviewType,
      difficulty,
      questionCount: 5,
      language,
      personality,
      jobDescription: jobDescription || '',
      analysisId: analysis?.analysisId,
      resumeAnalysis: analysis
        ? { extractedFacts: analysis.extractedFacts }
        : null,
    })

    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setResult(res.data)
  }

  return (
    <GlassCard className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F6FF]/8 pb-4">
        <SectionHeader
          title="Personalized Question Preview"
          subtitle="Generate resume-grounded AI questions tailored to your role, language, and interviewer personality"
          badge={<StatusBadge variant="active" label="AI Generator" />}
        />

        <PrimaryButton onClick={handleGenerate} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Generate AI Questions</span>
            </>
          )}
        </PrimaryButton>
      </div>

      {/* Personalization Controls */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="pq-type"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]"
          >
            Category
          </label>
          <select
            id="pq-type"
            value={interviewType}
            onChange={(e) => setInterviewType(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-2 text-xs text-[#F4F6FF]"
          >
            {INTERVIEW_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pq-diff"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]"
          >
            Difficulty
          </label>
          <select
            id="pq-diff"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-2 text-xs text-[#F4F6FF]"
          >
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pq-lang"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]"
          >
            Language
          </label>
          <select
            id="pq-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-2 text-xs text-[#F4F6FF]"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label} ({l.region})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pq-pers"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]"
          >
            Personality
          </label>
          <select
            id="pq-pers"
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-2 text-xs text-[#F4F6FF]"
          >
            {PERSONALITY_OPTIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 text-xs text-[#F4F6FF]"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-[#F59E0B]">
              {error.code === 'AI_NOT_CONFIGURED'
                ? 'Personalized AI Question Generation Unavailable'
                : 'Question Generation Failed'}
            </p>
            <p className="mt-1 text-[#9BA7C0]">{error.message}</p>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-5 space-y-3">
          {result.fallbackLanguageNotice && (
            <div className="rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2 text-xs text-[#F59E0B]">
              {result.fallbackLanguageNotice}
            </div>
          )}

          {result.questions.map((q) => (
            <div
              key={q.id}
              className="rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge variant="isolated" label={q.category} />
                  <StatusBadge variant="active" label={q.difficulty} />
                  {q.relatedResumeItem && (
                    <span className="rounded-full border border-[#32C5F4]/30 bg-[#32C5F4]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#32C5F4]">
                      Resume: {q.relatedResumeItem}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-[#9BA7C0]">
                  Q{q.number}
                </span>
              </div>

              <p className="mt-2.5 text-sm font-semibold text-[#F4F6FF]">
                {q.questionText}
              </p>
              <p className="mt-1.5 text-xs text-[#9BA7C0]">
                <strong className="text-[#D6C7FF]">Why asked:</strong>{' '}
                {q.reasonForAsking}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {q.evaluationCriteria.map((crit, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-[#F4F6FF]/8 bg-[#0B1020] px-2.5 py-1 text-[11px] text-[#9BA7C0]"
                  >
                    {crit}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  )
}
