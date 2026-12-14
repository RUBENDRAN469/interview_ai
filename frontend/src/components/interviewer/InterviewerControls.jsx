import {
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { PrimaryButton } from '../ui/PrimaryButton'
import { SecondaryButton } from '../ui/SecondaryButton'
import { StatusBadge } from '../ui/StatusBadge'

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function InterviewerControls({
  avatarState,
  isRecording,
  recordingSeconds,
  micStatusLabel,
  micPermissionDenied,
  speechSupported,
  speechPaused,
  recognitionSupported,
  muted,
  voices,
  selectedVoiceUri,
  onSelectVoice,
  onStartRecording,
  onStopRecording,
  onPlayQuestion,
  onPauseSpeech,
  onResumeSpeech,
  onReplayQuestion,
  onToggleMute,
}) {
  const isSpeaking = avatarState === 'speaking'

  return (
    <div className="space-y-4">
      {/* Recording + TTS Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/80 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            variant={
              isRecording
                ? 'isolated'
                : micPermissionDenied
                  ? 'danger'
                  : recognitionSupported
                    ? 'success'
                    : 'warning'
            }
            label={micStatusLabel}
            pulse={isRecording}
          />
          <span className="font-mono text-xs tabular-nums text-[#9BA7C0]">
            Rec: {formatDuration(recordingSeconds)}
          </span>
        </div>

        <span className="text-[11px] text-[#9BA7C0]">
          {recognitionSupported
            ? 'Web Speech STT Ready'
            : 'STT Unavailable · Text Fallback Active'}
        </span>
      </div>

      {/* Primary Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        {!isRecording ? (
          <PrimaryButton
            onClick={onStartRecording}
            ariaLabel="Start Recording"
            className="flex-1 min-w-[165px]"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Start Recording</span>
          </PrimaryButton>
        ) : (
          <button
            type="button"
            onClick={onStopRecording}
            aria-label="Stop Recording"
            className="inline-flex min-h-[42px] flex-1 min-w-[165px] items-center justify-center gap-2 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/18 px-4 py-2.5 text-sm font-semibold text-[#F4F6FF] shadow-lg shadow-[#EF4444]/15 transition hover:bg-[#EF4444]/28"
          >
            <MicOff className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
            <span>Stop Recording</span>
          </button>
        )}

        {/* TTS Play / Pause / Resume */}
        {!isSpeaking && !speechPaused && (
          <SecondaryButton
            onClick={onPlayQuestion}
            ariaLabel="Play Question"
            disabled={!speechSupported && !muted}
          >
            <Play className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <span>Play</span>
          </SecondaryButton>
        )}

        {isSpeaking && !speechPaused && (
          <SecondaryButton
            onClick={onPauseSpeech}
            ariaLabel="Pause Question Audio"
          >
            <Pause className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <span>Pause</span>
          </SecondaryButton>
        )}

        {speechPaused && (
          <SecondaryButton
            onClick={onResumeSpeech}
            ariaLabel="Resume Question Audio"
          >
            <Play className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>Resume</span>
          </SecondaryButton>
        )}

        <SecondaryButton
          onClick={onReplayQuestion}
          ariaLabel="Replay Question"
          disabled={!speechSupported && !muted}
        >
          <RotateCcw className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
          <span>Replay</span>
        </SecondaryButton>

        <SecondaryButton
          onClick={onToggleMute}
          ariaLabel={muted ? 'Unmute Interviewer' : 'Mute Interviewer'}
          aria-pressed={muted}
        >
          {muted ? (
            <>
              <VolumeX className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
              <span>Unmute</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-[#22C5F4]" aria-hidden="true" />
              <span>Mute</span>
            </>
          )}
        </SecondaryButton>
      </div>

      {/* Voice Selector */}
      <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-3">
        <label
          htmlFor="ai-voice-select"
          className="block text-[11px] font-semibold uppercase tracking-wider text-[#9BA7C0]"
        >
          Interviewer Voice (Text-to-Speech)
        </label>
        {speechSupported ? (
          <select
            id="ai-voice-select"
            value={selectedVoiceUri}
            onChange={(e) => onSelectVoice(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#F4F6FF]/12 bg-[#0B1020] px-2.5 py-2 text-xs text-[#F4F6FF] focus:border-[#32C5F4] focus:outline-none"
          >
            {voices.length === 0 ? (
              <option value="">System Default Voice</option>
            ) : (
              <>
                <option value="">Auto-match Configured Language</option>
                {voices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </>
            )}
          </select>
        ) : (
          <p className="mt-1.5 text-xs text-[#F59E0B]">
            SpeechSynthesis is unavailable in this browser. Questions remain
            readable on screen.
          </p>
        )}
      </div>
    </div>
  )
}
