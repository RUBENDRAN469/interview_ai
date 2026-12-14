import { motion } from 'framer-motion'

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = '',
  delay = 0,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className={`glass-surface rounded-2xl border border-[#F4F6FF]/8 p-5 sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[#F4F6FF]/8 pb-4">
          <div>
            {title && (
              <h2 className="text-base font-semibold tracking-tight text-[#F4F6FF] sm:text-lg">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </motion.section>
  )
}
