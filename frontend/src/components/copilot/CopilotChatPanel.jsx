import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  HelpCircle,
  Lightbulb,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { sendCopilotChat } from '../../services/copilotService'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { StatusBadge } from '../ui/StatusBadge'
import { SafeMarkdown } from './SafeMarkdown'

const COPILOT_MODES = [
  { id: 'explain_question', label: 'Explain Question', prompt: 'Break down what this interview question is testing.' },
  { id: 'hint', label: 'Hint (No Spoiler)', prompt: 'Give me step-by-step hints without revealing the complete answer.' },
  { id: 'approach', label: 'Answering Approach', prompt: 'Suggest a logical structure to organize my response.' },
  { id: 'key_topics', label: 'Key Topics', prompt: 'List the important technical or behavioral topics I should cover.' },
  { id: 'examples', label: 'Learning Example', prompt: 'Show an illustrative learning example for this concept.' },
  { id: 'explain_concept', label: 'Explain Concept', prompt: 'Explain the core technical concepts behind this question.' },
]

let messageSeq = 0
function nextTurnId(prefix) {
  messageSeq += 1
  return `${prefix}_${messageSeq}`
}

export function CopilotChatPanel({
  questionContext = null,
  compact = false,
  initialMessages = [],
}) {
  const shouldReduceMotion = useReducedMotion()
  const [mode, setMode] = useState('hint')
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState(initialMessages)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  async function submitPrompt(customMessage, selectedMode = mode) {
    const trimmed = (customMessage ?? input).trim()
    if (trimmed.length < 2 || isLoading) return

    const userTurn = {
      id: nextTurnId('u'),
      role: 'user',
      mode: selectedMode,
      content: trimmed,
    }

    const nextMessages = [...messages, userTurn]
    setMessages(nextMessages)
    if (!customMessage) setInput('')
    setError(null)
    setIsLoading(true)

    const historyForApi = nextMessages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }))

    const result = await sendCopilotChat({
      mode: selectedMode,
      message: trimmed,
      questionContext: questionContext || undefined,
      history: historyForApi,
    })

    setIsLoading(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    const data = result.data
    const assistantTurn = {
      id: nextTurnId('a'),
      role: 'assistant',
      mode: data.mode,
      content: data.replyMarkdown,
      keyTopics: data.keyTopics || [],
      hintsWithoutSpoilers: data.hintsWithoutSpoilers || [],
      followUpPrompts: data.followUpPrompts || [],
    }
    setMessages((prev) => [...prev, assistantTurn])
  }

  async function handleCopy(id, text) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      setCopiedId(null)
    }
  }

  function handleClear() {
    setMessages([])
    setError(null)
  }

  const suggestedPrompts = questionContext?.questionPrompt
    ? [
        'What is the interviewer really looking for in this question?',
        'Give me a subtle hint to start without spoiling the answer.',
        'Which key technical terms or trade-offs should I mention?',
      ]
    : [
        'How should I structure answers to system design rate-limiter questions?',
        'Give me hints to explain React reconciliation cleanly.',
        'What makes a strong STAR story without exaggerating metrics?',
      ]

  return (
    <GlassCard className={compact ? 'p-4' : 'p-5 sm:p-6'}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Bot className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F4F6FF] sm:text-base">
              AI Interview Copilot
            </h2>
            <StatusBadge variant="isolated" label="Practice Mode Only" />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#9BA7C0]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <span>
              Learning & coaching assistant — conversation stays in this browser session only.
            </span>
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3 py-1.5 text-xs font-medium text-[#9BA7C0] transition hover:border-[#EF4444]/40 hover:text-[#EF4444]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Chat</span>
          </button>
        )}
      </div>

      {/* Mode chips */}
      <div className="mt-3">
        <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-[#9BA7C0]">
          Coaching Action
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Copilot coaching mode">
          {COPILOT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              aria-pressed={mode === m.id}
              className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                mode === m.id
                  ? 'border-[#8157F5] bg-[#8157F5]/20 text-[#F4F6FF]'
                  : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:text-[#F4F6FF]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Suggested quick prompts */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {suggestedPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isLoading}
            onClick={() => submitPrompt(prompt, mode)}
            className="inline-flex items-center gap-1 rounded-full border border-[#32C5F4]/25 bg-[#32C5F4]/8 px-3 py-1 text-left text-[11px] text-[#32C5F4] transition hover:bg-[#32C5F4]/18 disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[260px] sm:max-w-none">{prompt}</span>
          </button>
        ))}
      </div>

      {/* Active question pill */}
      {questionContext?.questionPrompt && (
        <div className="mt-3 rounded-xl border border-[#8157F5]/25 bg-[#10182B]/80 px-3.5 py-2.5 text-xs text-[#9BA7C0]">
          <span className="font-semibold text-[#8157F5]">Active Question Context: </span>
          <span className="text-[#F4F6FF]">{questionContext.questionPrompt}</span>
        </div>
      )}

      {/* Session chat history */}
      <div
        className={`mt-4 space-y-3 overflow-y-auto pr-1 ${
          compact ? 'max-h-[320px]' : 'min-h-[220px] max-h-[440px]'
        }`}
        aria-live="polite"
      >
        {messages.length === 0 && !isLoading && (
          <div className="rounded-xl border border-dashed border-[#F4F6FF]/12 bg-[#10182B]/40 p-5 text-center">
            <HelpCircle className="mx-auto h-6 w-6 text-[#8157F5]" aria-hidden="true" />
            <p className="mt-2 text-xs font-medium text-[#F4F6FF]">
              Ask your Practice Copilot anything about a question or topic
            </p>
            <p className="mt-1 text-[11px] text-[#9BA7C0]">
              Pick a quick prompt above or type a follow-up question below.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`rounded-2xl border p-3.5 sm:p-4 ${
                msg.role === 'user'
                  ? 'ml-4 border-[#8157F5]/30 bg-[#8157F5]/12 sm:ml-8'
                  : 'mr-2 border-[#F4F6FF]/10 bg-[#10182B]/90 sm:mr-6'
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]">
                  {msg.role === 'user' ? 'You' : 'Practice Copilot'}
                </span>
                {msg.role === 'assistant' && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.id, msg.content)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#F4F6FF]/10 px-2 py-1 text-[11px] text-[#9BA7C0] transition hover:text-[#F4F6FF]"
                    aria-label="Copy assistant response"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#22C55E]" />
                        <span className="text-[#22C55E]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {msg.role === 'user' ? (
                <p className="text-xs text-[#F4F6FF] sm:text-sm">{msg.content}</p>
              ) : (
                <div className="space-y-3">
                  <SafeMarkdown content={msg.content} />

                  {msg.hintsWithoutSpoilers?.length > 0 && (
                    <div className="rounded-xl border border-[#32C5F4]/25 bg-[#32C5F4]/8 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#32C5F4]">
                        <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Thinking Hints (No Spoilers)</span>
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#E2E8F8]">
                        {msg.hintsWithoutSpoilers.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {msg.keyTopics?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.keyTopics.map((topic) => (
                        <span
                          key={topic}
                          className="rounded-full border border-[#F4F6FF]/12 bg-[#0B1020] px-2.5 py-0.5 text-[11px] text-[#9BA7C0]"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.followUpPrompts?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.followUpPrompts.map((fp) => (
                        <button
                          key={fp}
                          type="button"
                          disabled={isLoading}
                          onClick={() => submitPrompt(fp, 'follow_up')}
                          className="rounded-lg border border-[#8157F5]/30 bg-[#8157F5]/10 px-2.5 py-1 text-[11px] text-[#F4F6FF] transition hover:bg-[#8157F5]/20 disabled:opacity-50"
                        >
                          Ask: {fp}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <div className="flex items-center gap-2 rounded-xl border border-[#32C5F4]/25 bg-[#10182B] px-4 py-3 text-xs text-[#32C5F4]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Preparing practice guidance...</span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-xs text-[#F59E0B]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {error.code === 'AI_NOT_CONFIGURED'
                ? 'AI Provider Not Configured on Server'
                : 'Copilot Request Failed'}
            </p>
            <p className="mt-0.5 text-[#F4F6FF]/85">{error.message}</p>
          </div>
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submitPrompt(input, mode)
        }}
        className="mt-4 flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="copilot-chat-input" className="sr-only">
          Ask AI Interview Copilot a practice question
        </label>
        <input
          id="copilot-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a hint, explanation, concept breakdown, or approach..."
          maxLength={1500}
          className="min-h-[42px] flex-1 rounded-xl border border-[#F4F6FF]/12 bg-[#0B1020] px-3.5 py-2 text-xs text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:border-[#32C5F4] focus:outline-none sm:text-sm"
        />
        <PrimaryButton
          type="submit"
          disabled={isLoading || input.trim().length < 2}
          className="shrink-0"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isLoading ? 'Thinking...' : 'Ask Copilot'}</span>
        </PrimaryButton>
      </form>
    </GlassCard>
  )
}
