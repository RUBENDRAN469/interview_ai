import { motion, useReducedMotion } from 'framer-motion'

const DEFAULT_BAR_WEIGHTS = [
  0.22, 0.34, 0.48, 0.62, 0.78, 0.9, 0.72, 0.56,
  0.58, 0.76, 0.92, 0.74, 0.6, 0.44, 0.3, 0.2,
]

export function AudioVisualizer({
  state = 'idle',
  bars = null,
  muted = false,
}) {
  const shouldReduceMotion = useReducedMotion()
  const activeBars =
    Array.isArray(bars) && bars.length === 16 ? bars : DEFAULT_BAR_WEIGHTS

  return (
    <div
      className="w-full max-w-md rounded-2xl border border-[#F4F6FF]/8 bg-[#0B1020]/75 px-4 py-3"
      aria-label={`Audio waveform visualizer in ${state} state`}
    >
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#9BA7C0]">
        <span>
          {state === 'listening'
            ? 'Microphone Input Waveform'
            : state === 'speaking'
              ? 'AI Voice Output Waveform'
              : state === 'thinking'
                ? 'Cognitive Processing Pulse'
                : 'Audio Channel Standby'}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#32C5F4]">
          {muted && state === 'speaking' ? 'Muted' : state}
        </span>
      </div>

      <div
        aria-hidden="true"
        className="flex h-12 items-center justify-between gap-1.5"
      >
        {activeBars.map((level, index) => {
          const isListening = state === 'listening'
          const isSpeaking = state === 'speaking'
          const isThinking = state === 'thinking'

          const staticHeight = isListening
            ? `${Math.max(14, Math.round(level * 100))}%`
            : isSpeaking
              ? `${Math.round(level * 75)}%`
              : isThinking
                ? '36%'
                : '16%'

          const animateHeight = shouldReduceMotion
            ? staticHeight
            : isListening
              ? `${Math.max(14, Math.round(level * 100))}%`
              : isSpeaking
                ? ['20%', `${Math.round(level * 95)}%`, '26%', `${Math.round(level * 72)}%`, '20%']
                : isThinking
                  ? ['18%', '52%', '18%']
                  : ['14%', '22%', '14%']

          const transition = isListening
            ? { duration: 0.08, ease: 'easeOut' }
            : isSpeaking
              ? {
                  duration: 0.9,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: index * 0.04,
                }
              : isThinking
                ? {
                    duration: 1.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: index * 0.06,
                  }
                : {
                    duration: 2.6,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: index * 0.08,
                  }

          const barGradient = isListening
            ? 'from-[#32C5F4] to-[#67E8F9]'
            : isThinking
              ? 'from-[#8157F5] to-[#C4B5FD]'
              : isSpeaking
                ? 'from-[#8157F5] to-[#32C5F4]'
                : 'from-[#9BA7C0]/35 to-[#9BA7C0]/20'

          return (
            <motion.span
              key={index}
              animate={{ height: animateHeight }}
              transition={transition}
              className={`w-full max-w-[10px] rounded-full bg-gradient-to-t ${barGradient}`}
              style={{ minHeight: '6px' }}
            />
          )
        })}
      </div>
    </div>
  )
}
