import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import {
  CORE_TECH_TOPICS,
  extractSuggestedTopicsFromQuestion,
} from '../../features/copilot/copilotHelpers'
import { requestTopicExplanation } from '../../services/copilotService'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { StatusBadge } from '../ui/StatusBadge'

const LEVELS = ['Beginner', 'Intermediate', 'Advanced']

export function TechnicalExplainerPanel({
  questionPrompt = '',
  role = 'Software Engineer',
  onAskCopilotFollowUp = null,
}) {
  const detectedFromQuestion = extractSuggestedTopicsFromQuestion(questionPrompt)
  const [topic, setTopic] = useState(detectedFromQuestion[0] || 'JavaScript')
  const [level, setLevel] = useState('Intermediate')
  const [explanation, setExplanation] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleExplain(selectedTopic = topic) {
    const clean = (selectedTopic || '').trim()
    if (!clean) return
    setTopic(clean)
    setIsLoading(true)
    setError(null)

    const result = await requestTopicExplanation({
      topic: clean,
      questionContext: questionPrompt,
      role,
      level,
    })

    setIsLoading(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setExplanation(result.data)
  }

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
              Technical Concept Explainer
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#9BA7C0]">
            Select a topic below or type any technical term to study clear explanations, examples, and pitfalls.
          </p>
        </div>

        <div className="flex gap-1.5" role="group" aria-label="Explanation depth level">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              aria-pressed={level === lvl}
              className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                level === lvl
                  ? 'border-[#8157F5] bg-[#8157F5]/20 text-[#F4F6FF]'
                  : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Topic Search & Core Chips */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleExplain(topic)
        }}
        className="mt-4 flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="concept-topic-input" className="sr-only">
          Technical topic to explain
        </label>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9BA7C0]"
            aria-hidden="true"
          />
          <input
            id="concept-topic-input"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Type a technical topic (e.g., React Fiber, Indexing, CAP Theorem)..."
            maxLength={120}
            className="min-h-[42px] w-full rounded-xl border border-[#F4F6FF]/12 bg-[#0B1020] py-2 pr-3.5 pl-9 text-xs text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:border-[#32C5F4] focus:outline-none sm:text-sm"
          />
        </div>
        <PrimaryButton
          type="submit"
          disabled={isLoading || !topic.trim()}
          className="shrink-0"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isLoading ? 'Explaining...' : 'Explain Concept'}</span>
        </PrimaryButton>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Quick technical topics">
        {CORE_TECH_TOPICS.map((item) => (
          <button
            key={item}
            type="button"
            disabled={isLoading}
            onClick={() => handleExplain(item)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
              topic.toLowerCase() === item.toLowerCase()
                ? 'border-[#32C5F4] bg-[#32C5F4]/18 text-[#F4F6FF]'
                : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:border-[#32C5F4]/40 hover:text-[#F4F6FF]'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-xs text-[#F59E0B]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error.message}</span>
        </div>
      )}

      {explanation && (
        <div className="mt-6 space-y-4 border-t border-[#F4F6FF]/8 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#F4F6FF]">
              {explanation.topic}
            </h3>
            <div className="flex items-center gap-2">
              <StatusBadge variant="isolated" label={explanation.level} />
              <StatusBadge variant="active" label={explanation.provider} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#32C5F4]">
                Simple Explanation
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#E2E8F8] sm:text-sm">
                {explanation.simpleExplanation}
              </p>
            </div>

            <div className="rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8157F5]">
                Detailed Mechanics
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#E2E8F8] sm:text-sm">
                {explanation.detailedExplanation}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#22C55E]/25 bg-[#22C55E]/8 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#22C55E]">
              Real-World Example
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#E2E8F8] sm:text-sm">
              {explanation.realWorldExample}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FF]">
                Important Concepts
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-[#9BA7C0]">
                {explanation.importantConcepts.map((c, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#32C5F4]" />
                    <span className="text-[#E2E8F8]">{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#EF4444]/20 bg-[#EF4444]/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#EF4444]">
                Common Mistakes
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#E2E8F8]">
                {explanation.commonMistakes.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#32C5F4]">
                Common Interview Questions
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-[#E2E8F8]">
                {explanation.commonInterviewQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#F4F6FF]/10 bg-[#10182B]/80 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8157F5]">
                Follow-Up Practice Questions
              </p>
              <ul className="mt-2 space-y-2 text-xs text-[#E2E8F8]">
                {explanation.followUpPracticeQuestions.map((fq, idx) => (
                  <li key={idx} className="flex items-start justify-between gap-2">
                    <span>{fq}</span>
                    {onAskCopilotFollowUp && (
                      <button
                        type="button"
                        onClick={() => onAskCopilotFollowUp(fq)}
                        className="shrink-0 text-[11px] font-semibold text-[#32C5F4] hover:underline"
                      >
                        Practice
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  )
}
