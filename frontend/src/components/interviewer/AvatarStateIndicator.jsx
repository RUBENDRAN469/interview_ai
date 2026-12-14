import { BrainCircuit, Mic, Radio, Volume2 } from 'lucide-react'
import { StatusBadge } from '../ui/StatusBadge'

const STATE_CONFIG = {
  idle: {
    badgeLabel: 'Idle',
    badgeVariant: 'active',
    message: 'AI Interviewer is ready',
    hint: 'Click Replay Question to listen or Start Listening to respond.',
    icon: Radio,
    textColor: 'text-[#F4F6FF]',
    pulse: false,
  },
  listening: {
    badgeLabel: 'Listening',
    badgeVariant: 'isolated',
    message: 'Listening to your answer...',
    hint: 'Live microphone volume visualization active (not recorded).',
    icon: Mic,
    textColor: 'text-[#32C5F4]',
    pulse: true,
  },
  thinking: {
    badgeLabel: 'Thinking',
    badgeVariant: 'active',
    message: 'Analyzing your response...',
    hint: 'Processing response structure before next prompt.',
    icon: BrainCircuit,
    textColor: 'text-[#D6C7FF]',
    pulse: true,
  },
  speaking: {
    badgeLabel: 'Speaking',
    badgeVariant: 'success',
    message: 'AI Interviewer is speaking...',
    hint: 'Delivering prompt via browser speech synthesis.',
    icon: Volume2,
    textColor: 'text-[#32C5F4]',
    pulse: true,
  },
}

export function AvatarStateIndicator({ state = 'idle' }) {
  const cfg = STATE_CONFIG[state] || STATE_CONFIG.idle
  const Icon = cfg.icon

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center text-center"
    >
      <StatusBadge
        variant={cfg.badgeVariant}
        label={cfg.badgeLabel}
        pulse={cfg.pulse}
      />

      <p
        className={`mt-3 flex items-center justify-center gap-2 text-base font-semibold tracking-tight sm:text-lg ${cfg.textColor}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{cfg.message}</span>
      </p>

      <p className="mt-1 max-w-sm text-xs text-[#9BA7C0]">{cfg.hint}</p>
    </div>
  )
}
