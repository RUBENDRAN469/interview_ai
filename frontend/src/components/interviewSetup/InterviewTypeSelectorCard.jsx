import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { INTERVIEW_TYPES } from '../../features/interviewSetup/constants'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'

export function InterviewTypeSelectorCard({ value, onChange }) {
  return (
    <GlassCard as="section" className="p-5 sm:p-6" delay={0.08}>
      <SectionHeader
        title="3. Interview Type"
        subtitle="Choose the round format you want to simulate"
      />

      <div
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        role="radiogroup"
        aria-label="Interview type"
      >
        {INTERVIEW_TYPES.map((type) => {
          const Icon = type.icon
          const isSelected = value === type.value
          return (
            <motion.button
              key={type.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onChange(type.value)}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                isSelected
                  ? 'border-[#32C5F4]/70 bg-gradient-to-br from-[#32C5F4]/14 to-[#8157F5]/14 ring-1 ring-[#32C5F4]/35'
                  : 'border-[#F4F6FF]/8 bg-[#10182B]/80 hover:border-[#8157F5]/40 hover:bg-[#1B2540]/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ${
                      isSelected
                        ? 'bg-[#32C5F4]/20 text-[#32C5F4] ring-[#32C5F4]/40'
                        : 'bg-[#151D32] text-[#9BA7C0] ring-[#F4F6FF]/8'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#32C5F4] text-[#0B1020]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-[#F4F6FF]">
                  {type.label}
                </p>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
                {type.description}
              </p>
            </motion.button>
          )
        })}
      </div>
    </GlassCard>
  )
}
