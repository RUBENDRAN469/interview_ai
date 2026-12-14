import { motion } from 'framer-motion'

export function GlassCard({
  children,
  className = '',
  hover = false,
  delay = 0,
  as = 'div',
  ...props
}) {
  const MotionComponent = as === 'section' ? motion.section : motion.div

  return (
    <MotionComponent
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hover ? { y: -2 } : undefined}
      className={`glass-surface rounded-2xl border border-[#F4F6FF]/8 shadow-lg shadow-black/20 transition-colors duration-200 ${
        hover ? 'hover:border-[#8157F5]/35 hover:bg-[#1B2540]/75' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </MotionComponent>
  )
}
