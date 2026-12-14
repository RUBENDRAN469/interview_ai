import { motion } from 'framer-motion'
import { Briefcase, Check } from 'lucide-react'
import { EXPERIENCE_LEVELS } from '../../features/interviewSetup/constants'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'

export function ExperienceSelectorCard({ value, onChange }) {
  return (
    <GlassCard as="section" className="p-5 sm:p-6" delay={0.04}>
      <SectionHeader
        title="2. Experience Level"
        subtitle="Calibrates baseline expectations and technical depth"
      />

      <div
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        role="radiogroup"
        aria-label="Experience level"
      >
        {EXPERIENCE_LEVELS.map((level) => {
          const isSelected = value === level.value
          return (
            <motion.button
              key={level.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onChange(level.value)}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                isSelected
                  ? 'border-[#8157F5] bg-[#8157F5]/16 ring-1 ring-[#8157F5]/45'
                  : 'border-[#F4F6FF]/8 bg-[#10182B]/80 hover:border-[#32C5F4]/40 hover:bg-[#1B2540]/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#32C5F4]">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                    {level.range}
                  </span>
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8157F5] text-[#F4F6FF]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <p className="mt-2.5 text-sm font-semibold text-[#F4F6FF]">
                  {level.label}
                </p>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
                {level.hint}
              </p>
            </motion.button>
          )
        })}
      </div>
    </GlassCard>
  )
}
