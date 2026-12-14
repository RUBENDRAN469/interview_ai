import { motion } from 'framer-motion'
import { Check, Clock, Globe, HelpCircle, Sparkles } from 'lucide-react'
import {
  DIFFICULTY_LEVELS,
  DURATION_OPTIONS,
  LANGUAGE_OPTIONS,
  PERSONALITY_OPTIONS,
  QUESTION_COUNT_OPTIONS,
} from '../../features/interviewSetup/constants'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function DifficultyAndPreferencesCard({
  difficulty,
  duration,
  questionCount,
  language,
  personality,
  onChangeField,
}) {
  return (
    <GlassCard as="section" className="space-y-7 p-5 sm:p-6" delay={0.12}>
      {/* Difficulty */}
      <div>
        <SectionHeader
          title="4. Difficulty Level"
          subtitle="Sets question complexity and depth of follow-up probing"
        />

        <div
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
          role="radiogroup"
          aria-label="Difficulty level"
        >
          {DIFFICULTY_LEVELS.map((item) => {
            const isSelected = difficulty === item.value
            return (
              <motion.button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onChangeField('difficulty', item.value)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#8157F5] bg-[#8157F5]/16 ring-1 ring-[#8157F5]/45'
                    : 'border-[#F4F6FF]/8 bg-[#10182B]/80 hover:border-[#32C5F4]/40 hover:bg-[#1B2540]/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge variant={item.badgeTone} label={item.label} />
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8157F5] text-[#F4F6FF]">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#9BA7C0]">
                  {item.explanation}
                </p>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Duration & Question Count */}
      <div className="grid grid-cols-1 gap-6 border-t border-[#F4F6FF]/8 pt-6 md:grid-cols-2">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
            <Clock className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <span>Duration</span>
          </p>
          <p className="mt-0.5 text-xs text-[#9BA7C0]">
            Target session length in minutes
          </p>
          <div
            className="mt-3 grid grid-cols-4 gap-2 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-1.5"
            role="radiogroup"
            aria-label="Interview duration"
          >
            {DURATION_OPTIONS.map((mins) => {
              const isSelected = duration === mins
              return (
                <button
                  key={mins}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeField('duration', mins)}
                  className={`min-h-[40px] rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#8157F5] to-[#6B42E8] text-[#F4F6FF] shadow-md shadow-[#8157F5]/25'
                      : 'text-[#9BA7C0] hover:bg-[#1B2540] hover:text-[#F4F6FF]'
                  }`}
                >
                  {mins}m
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
            <HelpCircle className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
            <span>Question Count</span>
          </p>
          <p className="mt-0.5 text-xs text-[#9BA7C0]">
            Planned number of prompts
          </p>
          <div
            className="mt-3 grid grid-cols-4 gap-2 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-1.5"
            role="radiogroup"
            aria-label="Question count"
          >
            {QUESTION_COUNT_OPTIONS.map((count) => {
              const isSelected = questionCount === count
              return (
                <button
                  key={count}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeField('questionCount', count)}
                  className={`min-h-[40px] rounded-lg px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#32C5F4]/85 to-[#8157F5]/85 text-[#F4F6FF] shadow-md'
                      : 'text-[#9BA7C0] hover:bg-[#1B2540] hover:text-[#F4F6FF]'
                  }`}
                >
                  {count} Qs
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Language & Personality */}
      <div className="space-y-6 border-t border-[#F4F6FF]/8 pt-6">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
            <Globe className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <span>Interview Language</span>
          </p>
          <div
            className="mt-3 grid grid-cols-3 gap-2.5"
            role="radiogroup"
            aria-label="Interview language"
          >
            {LANGUAGE_OPTIONS.map((lang) => {
              const isSelected = language === lang.value
              return (
                <button
                  key={lang.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeField('language', lang.value)}
                  className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition ${
                    isSelected
                      ? 'border-[#32C5F4]/70 bg-[#32C5F4]/15 text-[#F4F6FF]'
                      : 'border-[#F4F6FF]/8 bg-[#10182B]/80 text-[#9BA7C0] hover:border-[#8157F5]/40 hover:text-[#F4F6FF]'
                  }`}
                >
                  <span className="text-xs font-semibold sm:text-sm">
                    {lang.label}
                  </span>
                  <span className="text-[10px] text-[#9BA7C0]">
                    {lang.region}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
            <Sparkles className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
            <span>Interviewer Personality</span>
          </p>
          <div
            className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Interviewer personality"
          >
            {PERSONALITY_OPTIONS.map((item) => {
              const isSelected = personality === item.value
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChangeField('personality', item.value)}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#8157F5] bg-[#8157F5]/16 ring-1 ring-[#8157F5]/40'
                      : 'border-[#F4F6FF]/8 bg-[#10182B]/80 hover:border-[#32C5F4]/40 hover:bg-[#1B2540]/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F4F6FF]">
                      {item.label}
                    </span>
                    {isSelected && (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#8157F5] text-[#F4F6FF]">
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
                    {item.description}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </GlassCard>
  )
}
