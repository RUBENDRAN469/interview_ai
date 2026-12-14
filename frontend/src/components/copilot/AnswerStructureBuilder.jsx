import {
  AlertTriangle,
  Check,
  Copy,
  Layers,
  Loader2,
  SendToBack,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import {
  FRAMEWORK_STRUCTURES,
  assembleStructuredAnswer,
  inferFrameworkFromCategory,
} from '../../features/copilot/copilotHelpers'
import { requestAnswerPlan } from '../../services/copilotService'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { StatusBadge } from '../ui/StatusBadge'

const FRAMEWORK_OPTIONS = Object.values(FRAMEWORK_STRUCTURES)

export function AnswerStructureBuilder({
  questionPrompt = '',
  questionCategory = 'Technical',
  role = 'Software Engineer',
  experience = 'Fresher',
  onApplyDraftToAnswer = null,
}) {
  const [frameworkId, setFrameworkId] = useState(() =>
    inferFrameworkFromCategory(questionCategory)
  )
  const [customPrompt, setCustomPrompt] = useState(questionPrompt)
  const [notesBySection, setNotesBySection] = useState({})
  const [aiGuide, setAiGuide] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const activeFramework =
    FRAMEWORK_STRUCTURES[frameworkId] || FRAMEWORK_STRUCTURES.technical

  const assembledDraft = assembleStructuredAnswer(frameworkId, notesBySection)

  async function handleGenerateAiGuide() {
    const promptToPlan = (customPrompt || questionPrompt || '').trim()
    if (promptToPlan.length < 5) {
      setError({
        code: 'VALIDATION_ERROR',
        message: 'Enter an interview question (at least 5 characters) first.',
      })
      return
    }

    setIsLoading(true)
    setError(null)

    const result = await requestAnswerPlan({
      questionPrompt: promptToPlan,
      questionCategory,
      framework: frameworkId,
      role,
      experience,
      candidateNotes: assembledDraft,
    })

    setIsLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }

    setAiGuide(result.data)
  }

  async function handleCopyDraft() {
    if (!assembledDraft) return
    try {
      await navigator.clipboard.writeText(assembledDraft)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Layers className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
              Answer Structure Builder
            </h2>
            <StatusBadge variant="active" label={activeFramework.label} />
          </div>
          <p className="mt-1 text-xs text-[#9BA7C0]">
            Organize your own genuine experience and reasoning step-by-step before answering.
          </p>
        </div>

        <PrimaryButton
          onClick={handleGenerateAiGuide}
          disabled={isLoading || (customPrompt || '').trim().length < 5}
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isLoading ? 'Generating Guide...' : 'Get AI Structure Guide'}</span>
        </PrimaryButton>
      </div>

      {/* Framework Selector */}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Answer structure framework">
        {FRAMEWORK_OPTIONS.map((fw) => (
          <button
            key={fw.id}
            type="button"
            onClick={() => setFrameworkId(fw.id)}
            aria-pressed={frameworkId === fw.id}
            className={`min-h-[34px] rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              frameworkId === fw.id
                ? 'border-[#32C5F4] bg-[#32C5F4]/15 text-[#F4F6FF]'
                : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
            }`}
          >
            {fw.label}
          </button>
        ))}
      </div>

      {/* Question Input if opened standalone */}
      <div className="mt-4">
        <label
          htmlFor="structure-question-input"
          className="mb-1.5 block text-xs font-medium text-[#9BA7C0]"
        >
          Target Interview Question
        </label>
        <input
          id="structure-question-input"
          type="text"
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="Paste or type the interview question you are planning..."
          className="min-h-[40px] w-full rounded-xl border border-[#F4F6FF]/12 bg-[#0B1020] px-3.5 py-2 text-xs text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:border-[#32C5F4] focus:outline-none sm:text-sm"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#F59E0B]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error.message}</span>
        </div>
      )}

      {/* 4 Structured Sections */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {activeFramework.sections.map((section, idx) => {
          const aiSec = aiGuide?.sections?.[idx]
          return (
            <div
              key={section.key}
              className="flex flex-col rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/80 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`plan-sec-${section.key}`}
                  className="text-xs font-semibold uppercase tracking-wider text-[#32C5F4]"
                >
                  {idx + 1}. {section.title}
                </label>
                {aiSec && <StatusBadge variant="isolated" label="AI Guide" />}
              </div>

              {aiSec && (
                <div className="mt-2 space-y-1.5 rounded-xl border border-[#8157F5]/25 bg-[#0B1020]/70 p-2.5 text-[11px]">
                  <p className="text-[#E2E8F8]">{aiSec.guidance}</p>
                  {aiSec.keyPointsToInclude?.length > 0 && (
                    <ul className="list-disc space-y-0.5 pl-4 text-[#9BA7C0]">
                      {aiSec.keyPointsToInclude.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}
                  <p className="italic text-[#32C5F4]">Prompt: {aiSec.draftingPrompt}</p>
                </div>
              )}

              <textarea
                id={`plan-sec-${section.key}`}
                rows={3}
                value={notesBySection[section.key] || ''}
                onChange={(e) =>
                  setNotesBySection((prev) => ({
                    ...prev,
                    [section.key]: e.target.value,
                  }))
                }
                placeholder={section.placeholder}
                className="mt-2.5 w-full flex-1 resize-y rounded-xl border border-[#F4F6FF]/10 bg-[#0B1020] p-3 text-xs leading-relaxed text-[#F4F6FF] placeholder-[#9BA7C0]/55 focus:border-[#8157F5] focus:outline-none"
              />
            </div>
          )
        })}
      </div>

      {aiGuide?.pitfallsToAvoid?.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/8 p-3.5 text-xs">
          <p className="font-semibold text-[#F59E0B]">Common Pitfalls to Avoid</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#E2E8F8]">
            {aiGuide.pitfallsToAvoid.map((pitfall, idx) => (
              <li key={idx}>{pitfall}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Draft actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F6FF]/8 pt-4">
        <p className="text-[11px] text-[#9BA7C0]">
          Tip: Keep notes truthful to your own real work—use placeholders until ready.
        </p>
        <div className="flex flex-wrap gap-2">
          <SecondaryButton
            onClick={handleCopyDraft}
            disabled={!assembledDraft}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied Outline' : 'Copy Outline'}</span>
          </SecondaryButton>

          {onApplyDraftToAnswer && (
            <PrimaryButton
              onClick={() => onApplyDraftToAnswer(assembledDraft)}
              disabled={!assembledDraft}
            >
              <SendToBack className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Insert Draft into Answer</span>
            </PrimaryButton>
          )}
        </div>
      </div>
    </GlassCard>
  )
}
