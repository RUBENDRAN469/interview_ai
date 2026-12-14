import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Radio,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { GlassCard } from '../ui/GlassCard'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { StatusBadge } from '../ui/StatusBadge'

function countWords(text) {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function AnswerWorkspace({
  answerText,
  interimTranscript,
  isRecording,
  recordingSeconds,
  inputMethod,
  recognitionSupported,
  submittedRecord,
  isSubmitting,
  submitError,
  onChangeAnswer,
  onClearAnswer,
  onSubmitAnswer,
  onEvaluateAnswer,
  isEvaluating = false,
  hasEvaluation = false,
}) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const [emptyAttemptError, setEmptyAttemptError] = useState(null)

  const trimmed = answerText.trim()
  const wordCount = countWords(answerText)
  const charCount = answerText.length
  const isLongAnswer = wordCount >= 8 || trimmed.length >= 40
  const isSubmittedAndUnchanged =
    Boolean(submittedRecord) && submittedRecord.answerText === trimmed

  function handleClearClick() {
    setEmptyAttemptError(null)
    if (!trimmed) return
    if (isLongAnswer) {
      setConfirmClearOpen(true)
      return
    }
    onClearAnswer()
  }

  function handleConfirmClear() {
    setConfirmClearOpen(false)
    setEmptyAttemptError(null)
    onClearAnswer()
  }

  function handleSubmitClick() {
    if (!trimmed) {
      setEmptyAttemptError(
        'Please speak or type an answer before submitting.'
      )
      return
    }
    setEmptyAttemptError(null)
    onSubmitAnswer()
  }

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4F6FF]/8 pb-4">
        <div>
          <h3 className="text-base font-semibold text-[#F4F6FF]">
            Answer Workspace
          </h3>
          <p className="mt-0.5 text-xs text-[#9BA7C0]">
            {recognitionSupported
              ? 'Speak using Start Recording or edit your answer directly below.'
              : 'Speech recognition is unavailable in this browser; type your answer below.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {submittedRecord && (
            <StatusBadge
              variant={isSubmittedAndUnchanged ? 'success' : 'warning'}
              label={isSubmittedAndUnchanged ? 'Saved' : 'Unsaved Edits'}
            />
          )}
          <StatusBadge
            variant={isRecording ? 'isolated' : 'planned'}
            label={`Input: ${inputMethod}`}
            pulse={isRecording}
          />
        </div>
      </div>

      {/* Live Transcription Area */}
      <div
        aria-live="polite"
        className="mt-4 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/90 p-3.5"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]">
          <span className="flex items-center gap-1.5">
            <Radio
              className={`h-3.5 w-3.5 ${
                isRecording ? 'text-[#32C5F4]' : 'text-[#9BA7C0]'
              }`}
              aria-hidden="true"
            />
            <span>Live Transcription Stream</span>
          </span>
          <span className="font-mono text-[10px] text-[#32C5F4]">
            {isRecording
              ? 'Capturing Speech...'
              : recognitionSupported
                ? 'Standby'
                : 'Text Fallback'}
          </span>
        </div>

        <p className="mt-2 min-h-[24px] text-xs leading-relaxed text-[#9BA7C0]">
          {interimTranscript ? (
            <span className="text-[#32C5F4] italic">
              {interimTranscript}
            </span>
          ) : isRecording ? (
            recognitionSupported ? (
              'Listening for spoken words... speech will stream into the editor below.'
            ) : (
              'Microphone waveform active. Speech-to-text is unsupported in this browser — type your answer below.'
            )
          ) : (
            'Press Start Recording to transcribe speech live, or write directly in the answer box.'
          )}
        </p>
      </div>

      {/* Editable Answer Textarea */}
      <div className="mt-4">
        <label htmlFor="candidate-answer-textarea" className="sr-only">
          Editable interview answer
        </label>
        <textarea
          id="candidate-answer-textarea"
          rows={6}
          value={answerText}
          onChange={(e) => {
            setEmptyAttemptError(null)
            onChangeAnswer(e.target.value)
          }}
          placeholder="Your spoken response appears here automatically. You can also type or edit your answer before submitting..."
          className="w-full resize-y rounded-2xl border border-[#F4F6FF]/12 bg-[#0B1020] p-4 text-sm leading-relaxed text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:border-[#32C5F4] focus:outline-none"
        />
      </div>

      {/* Metrics Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9BA7C0]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-[#8157F5]" aria-hidden="true" />
            <strong className="font-mono text-[#F4F6FF]">{wordCount}</strong>{' '}
            word{wordCount === 1 ? '' : 's'}
          </span>
          <span>
            <strong className="font-mono text-[#F4F6FF]">{charCount}</strong>{' '}
            char{charCount === 1 ? '' : 's'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
            Recording:{' '}
            <strong className="font-mono text-[#F4F6FF]">
              {formatDuration(recordingSeconds)}
            </strong>
          </span>
        </div>

        <span className="text-[11px] text-[#9BA7C0]">
          Raw audio is never uploaded or stored
        </span>
      </div>

      {/* Confirm Clear Long Answer */}
      {confirmClearOpen && (
        <div
          role="alertdialog"
          aria-label="Confirm clearing answer"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-xs"
        >
          <span className="font-medium text-[#F4F6FF]">
            Clear your {wordCount}-word answer? This cannot be undone.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="rounded-lg border border-[#F4F6FF]/15 bg-[#151D32] px-3 py-1.5 font-medium text-[#F4F6FF] hover:bg-[#1B2540]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmClear}
              className="rounded-lg bg-[#EF4444] px-3 py-1.5 font-semibold text-white hover:brightness-110"
            >
              Confirm Clear
            </button>
          </div>
        </div>
      )}

      {/* Validation & Submit Errors */}
      {(emptyAttemptError || submitError) && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-3.5 py-2.5 text-xs text-[#EF4444]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{emptyAttemptError || submitError}</span>
        </div>
      )}

      {/* Submitted Confirmation */}
      {isSubmittedAndUnchanged && !submitError && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-3.5 py-2.5 text-xs text-[#22C55E]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Answer saved for this question ({submittedRecord.wordCount} words).
            You can continue or navigate between questions safely.
          </span>
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F6FF]/8 pt-4">
        <SecondaryButton
          onClick={handleClearClick}
          disabled={!trimmed || isSubmitting}
          ariaLabel="Clear Answer"
        >
          <Trash2 className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
          <span>Clear Answer</span>
        </SecondaryButton>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSubmittedAndUnchanged && onEvaluateAnswer && (
            <SecondaryButton
              onClick={onEvaluateAnswer}
              disabled={isEvaluating}
              ariaLabel="Evaluate Answer with AI"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#32C5F4]" aria-hidden="true" />
                  <span>Evaluating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                  <span>{hasEvaluation ? 'Refresh AI View' : 'Evaluate with AI'}</span>
                </>
              )}
            </SecondaryButton>
          )}

          <PrimaryButton
            onClick={handleSubmitClick}
            disabled={isSubmitting}
            ariaLabel="Submit Answer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submittedRecord ? 'Update Submitted Answer' : 'Submit Answer'}
                </span>
              </>
            )}
          </PrimaryButton>
        </div>
      </div>
    </GlassCard>
  )
}
