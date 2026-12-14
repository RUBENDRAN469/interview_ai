import { motion, useReducedMotion } from 'framer-motion'
import { useState } from 'react'

const SIZE_CLASSES = {
  sm: {
    container: 'h-20 w-20',
    core: 'h-12 w-12',
    ring1: 'h-16 w-16',
    ring2: 'h-20 w-20',
  },
  md: {
    container: 'h-28 w-28',
    core: 'h-16 w-16',
    ring1: 'h-22 w-22',
    ring2: 'h-28 w-28',
  },
  lg: {
    container: 'h-36 w-36',
    core: 'h-20 w-20',
    ring1: 'h-28 w-28',
    ring2: 'h-36 w-36',
  },
}

export function AIOrb({
  size = 'md',
  active = false,
  interactive = false,
  onClick,
  ariaLabel = 'InterviewIQ AI Assistant Orb',
}) {
  const [hovered, setHovered] = useState(false)
  const shouldReduceMotion = useReducedMotion()
  const dims = SIZE_CLASSES[size] || SIZE_CLASSES.md

  const isHighlighted = active || hovered

  const coreAnimate = shouldReduceMotion
    ? { scale: 1 }
    : active
      ? { scale: [1, 1.07, 1], rotate: [0, 8, -8, 0] }
      : hovered
        ? { scale: 1.08 }
        : { scale: [1, 1.035, 1] }

  const coreTransition = shouldReduceMotion
    ? { duration: 0.1 }
    : active
      ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
      : hovered
        ? { duration: 0.25, ease: 'easeOut' }
        : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }

  const Wrapper = interactive ? 'button' : 'div'

  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={interactive ? onClick : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={interactive ? ariaLabel : undefined}
      aria-pressed={interactive ? active : undefined}
      className={`relative flex shrink-0 items-center justify-center rounded-full ${dims.container} ${
        interactive ? 'cursor-pointer focus-visible:outline-2 focus-visible:outline-[#32C5F4]' : ''
      }`}
    >
      {/* Ambient soft glow */}
      <motion.span
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? { opacity: 0.45 }
            : {
                opacity: isHighlighted ? [0.45, 0.72, 0.45] : [0.25, 0.42, 0.25],
                scale: isHighlighted ? [1, 1.12, 1] : [0.96, 1.04, 0.96],
              }
        }
        transition={{
          duration: active ? 2 : 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#8157F5]/45 to-[#32C5F4]/40 blur-xl"
      />

      {/* Outer pulsing ring */}
      <motion.span
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? { opacity: 0.35 }
            : active
              ? { scale: [0.92, 1.14], opacity: [0.65, 0] }
              : { scale: isHighlighted ? 1.06 : 1, opacity: isHighlighted ? 0.55 : 0.25 }
        }
        transition={
          active && !shouldReduceMotion
            ? { duration: 1.8, repeat: Infinity, ease: 'easeOut' }
            : { duration: 0.3 }
        }
        className={`absolute rounded-full border border-[#32C5F4]/45 ${dims.ring2}`}
      />

      {/* Inner orbital ring */}
      <motion.span
        aria-hidden="true"
        animate={
          shouldReduceMotion
            ? { opacity: 0.5 }
            : active
              ? { scale: [0.95, 1.12], opacity: [0.75, 0.1] }
              : { rotate: 360 }
        }
        transition={
          active && !shouldReduceMotion
            ? { duration: 1.8, repeat: Infinity, ease: 'easeOut', delay: 0.4 }
            : { duration: 18, repeat: Infinity, ease: 'linear' }
        }
        className={`absolute rounded-full border border-dashed border-[#8157F5]/55 ${dims.ring1}`}
      />

      {/* Orb core */}
      <motion.span
        aria-hidden="true"
        animate={coreAnimate}
        transition={coreTransition}
        className={`orb-core-gradient relative flex items-center justify-center rounded-full shadow-lg shadow-[#8157F5]/40 ring-1 ring-[#F4F6FF]/35 ${dims.core}`}
      >
        <span className="h-2/5 w-2/5 rounded-full bg-[#F4F6FF]/55 blur-[2px]" />
      </motion.span>
    </Wrapper>
  )
}
