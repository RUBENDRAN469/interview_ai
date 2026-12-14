import { motion, useReducedMotion } from 'framer-motion'

const AMBIENT_PARTICLES = [
  { id: 1, x: -78, y: -56, size: 5, color: 'bg-[#32C5F4]', delay: 0 },
  { id: 2, x: 84, y: -44, size: 4, color: 'bg-[#8157F5]', delay: 0.7 },
  { id: 3, x: -70, y: 62, size: 4, color: 'bg-[#8157F5]', delay: 1.3 },
  { id: 4, x: 76, y: 58, size: 5, color: 'bg-[#32C5F4]', delay: 0.4 },
]

const ORBITING_PARTICLES = [
  { id: 'orb-1', angle: 0, color: 'bg-[#32C5F4]', size: 'h-2.5 w-2.5' },
  { id: 'orb-2', angle: 90, color: 'bg-[#8157F5]', size: 'h-2 w-2' },
  { id: 'orb-3', angle: 180, color: 'bg-[#F4F6FF]', size: 'h-2.5 w-2.5' },
  { id: 'orb-4', angle: 270, color: 'bg-[#32C5F4]', size: 'h-2 w-2' },
]

export function AIInterviewerAvatar({
  state = 'idle',
  audioLevel = 0,
}) {
  const shouldReduceMotion = useReducedMotion()
  const clampedLevel = Math.min(1, Math.max(0, audioLevel))

  const listeningScale = 1 + clampedLevel * 0.16

  const containerFloat =
    shouldReduceMotion || state !== 'idle'
      ? { y: 0 }
      : { y: [0, -7, 0] }

  const coreAnimate = shouldReduceMotion
    ? { scale: 1 }
    : state === 'listening'
      ? { scale: listeningScale }
      : state === 'speaking'
        ? { scale: [1, 1.1, 0.97, 1.08, 1] }
        : state === 'thinking'
          ? { scale: [0.98, 1.03, 0.98] }
          : { scale: [1, 1.04, 1] }

  const coreTransition = shouldReduceMotion
    ? { duration: 0.1 }
    : state === 'listening'
      ? { duration: 0.08, ease: 'easeOut' }
      : state === 'speaking'
        ? { duration: 1.35, repeat: Infinity, ease: 'easeInOut' }
        : state === 'thinking'
          ? { duration: 2.0, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 4.0, repeat: Infinity, ease: 'easeInOut' }

  return (
    <motion.div
      animate={containerFloat}
      transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      className="relative flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64"
      aria-label={`AI Interviewer Avatar in ${state} state`}
    >
      {/* Subtle Ambient Particles */}
      {!shouldReduceMotion &&
        AMBIENT_PARTICLES.map((p) => (
          <motion.span
            key={p.id}
            aria-hidden="true"
            style={{
              width: p.size,
              height: p.size,
              marginLeft: p.x,
              marginTop: p.y,
            }}
            animate={{
              opacity: state === 'idle' ? [0.25, 0.65, 0.25] : [0.4, 0.9, 0.4],
              y: [0, -6, 0],
            }}
            transition={{
              duration: 3.6,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: p.delay,
            }}
            className={`pointer-events-none absolute rounded-full ${p.color} blur-[0.5px]`}
          />
        ))}

      {/* Back Aura Glow */}
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? { opacity: 0.45 }
            : state === 'listening'
              ? {
                  scale: 1.05 + clampedLevel * 0.2,
                  opacity: 0.45 + clampedLevel * 0.4,
                }
              : state === 'thinking'
                ? { scale: [1, 1.12, 1], opacity: [0.45, 0.72, 0.45] }
                : state === 'speaking'
                  ? { scale: [1, 1.18, 1.02, 1.15, 1], opacity: [0.5, 0.8, 0.5] }
                  : { scale: [0.96, 1.05, 0.96], opacity: [0.3, 0.5, 0.3] }
        }
        transition={
          state === 'listening'
            ? { duration: 0.1 }
            : { duration: state === 'speaking' ? 1.4 : 3.8, repeat: Infinity, ease: 'easeInOut' }
        }
        className={`absolute h-44 w-44 rounded-full blur-2xl transition-colors duration-300 ${
          state === 'listening'
            ? 'bg-[#32C5F4]/45'
            : state === 'thinking'
              ? 'bg-[#8157F5]/55'
              : state === 'speaking'
                ? 'bg-gradient-to-tr from-[#8157F5]/55 to-[#32C5F4]/55'
                : 'bg-gradient-to-tr from-[#8157F5]/35 to-[#32C5F4]/30'
        }`}
      />

      {/* Listening: Cyan Sound-Wave Rings */}
      {state === 'listening' && (
        <>
          <motion.span
            aria-hidden="true"
            animate={
              shouldReduceMotion
                ? { opacity: 0.6 }
                : {
                    scale: [0.9, 1.28 + clampedLevel * 0.25],
                    opacity: [0.75, 0],
                  }
            }
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            className="absolute h-40 w-40 rounded-full border-2 border-[#32C5F4]/70"
          />
          <motion.span
            aria-hidden="true"
            animate={
              shouldReduceMotion
                ? { opacity: 0.45 }
                : {
                    scale: [0.92, 1.32 + clampedLevel * 0.25],
                    opacity: [0.6, 0],
                  }
            }
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeOut',
              delay: 0.6,
            }}
            className="absolute h-40 w-40 rounded-full border border-[#32C5F4]/55"
          />
        </>
      )}

      {/* Thinking: Purple Rotating Gradient Ring & Orbiting Particles */}
      {state === 'thinking' && (
        <>
          <motion.div
            aria-hidden="true"
            animate={shouldReduceMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            style={{
              background:
                'conic-gradient(from 0deg, rgba(129,87,245,0.95), rgba(50,197,244,0.2), rgba(129,87,245,0.05), rgba(129,87,245,0.95))',
            }}
            className="absolute h-44 w-44 rounded-full p-[3px] shadow-lg shadow-[#8157F5]/30"
          >
            <div className="h-full w-full rounded-full bg-[#0B1020]/90" />
          </motion.div>

          <motion.div
            aria-hidden="true"
            animate={shouldReduceMotion ? undefined : { rotate: -360 }}
            transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
            className="absolute h-52 w-52"
          >
            {ORBITING_PARTICLES.map((particle) => {
              const rad = (particle.angle * Math.PI) / 180
              const radius = 96
              const x = Math.cos(rad) * radius
              const y = Math.sin(rad) * radius
              return (
                <span
                  key={particle.id}
                  style={{
                    transform: `translate(${x}px, ${y}px)`,
                  }}
                  className={`absolute top-1/2 left-1/2 -mt-1 -ml-1 rounded-full shadow-md ${particle.color} ${particle.size}`}
                />
              )
            })}
          </motion.div>
        </>
      )}

      {/* Speaking: Expanding & Contracting Harmonic Rings */}
      {state === 'speaking' && (
        <>
          <motion.span
            aria-hidden="true"
            animate={
              shouldReduceMotion
                ? { opacity: 0.65 }
                : { scale: [0.95, 1.24, 1.02, 1.2, 0.95], opacity: [0.65, 0.25, 0.6, 0.2, 0.65] }
            }
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute h-44 w-44 rounded-full border-2 border-[#8157F5]/65 shadow-[0_0_24px_rgba(129,87,245,0.35)]"
          />
          <motion.span
            aria-hidden="true"
            animate={
              shouldReduceMotion
                ? { opacity: 0.5 }
                : { scale: [1.02, 1.32, 1.08], opacity: [0.5, 0, 0.4] }
            }
            transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
            className="absolute h-44 w-44 rounded-full border border-[#32C5F4]/60"
          />
        </>
      )}

      {/* Static Outer Frame Ring */}
      <div
        aria-hidden="true"
        className={`absolute h-40 w-40 rounded-full border transition-colors duration-300 ${
          state === 'listening'
            ? 'border-[#32C5F4]/70 shadow-[0_0_28px_rgba(50,197,244,0.35)]'
            : state === 'thinking'
              ? 'border-[#8157F5]/60'
              : state === 'speaking'
                ? 'border-[#32C5F4]/50 shadow-[0_0_30px_rgba(129,87,245,0.35)]'
                : 'border-[#F4F6FF]/15'
        }`}
      />

      {/* Central Orb Core */}
      <motion.div
        animate={coreAnimate}
        transition={coreTransition}
        className={`relative flex h-28 w-28 items-center justify-center rounded-full shadow-2xl ring-2 transition-colors duration-300 sm:h-32 sm:w-32 ${
          state === 'listening'
            ? 'ring-[#32C5F4]/75 shadow-[#32C5F4]/35'
            : state === 'thinking'
              ? 'ring-[#8157F5]/75 shadow-[#8157F5]/45'
              : state === 'speaking'
                ? 'ring-[#F4F6FF]/45 shadow-[#8157F5]/50'
                : 'ring-[#F4F6FF]/25 shadow-[#8157F5]/30'
        }`}
        style={{
          background:
            state === 'listening'
              ? 'radial-gradient(circle at 32% 28%, #F4F6FF 0%, #32C5F4 38%, #1B2540 82%, #0B1020 100%)'
              : state === 'thinking'
                ? 'radial-gradient(circle at 32% 28%, #F4F6FF 0%, #8157F5 45%, #1B2540 85%, #0B1020 100%)'
                : 'radial-gradient(circle at 32% 28%, #F4F6FF 0%, #32C5F4 26%, #8157F5 66%, #151D32 100%)',
        }}
      >
        {/* Inner specular highlight */}
        <span
          aria-hidden="true"
          className="h-11 w-11 rounded-full bg-[#F4F6FF]/45 blur-[3px]"
        />
      </motion.div>
    </motion.div>
  )
}
