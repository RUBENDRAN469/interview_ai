import { AnimatePresence, motion } from 'framer-motion'
import { Check, PenTool, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { JOB_ROLES } from '../../features/interviewSetup/constants'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function RoleSelectorCard({
  selectedRolePreset,
  customRole,
  error,
  onSelectPreset,
  onChangeCustomRole,
}) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return JOB_ROLES
    return JOB_ROLES.filter(
      (role) =>
        role.label.toLowerCase().includes(q) ||
        role.category.toLowerCase().includes(q) ||
        role.label === 'Custom Role'
    )
  }, [searchQuery])

  const trimmedQuery = searchQuery.trim()
  const hasExactPresetMatch = JOB_ROLES.some(
    (r) => r.label.toLowerCase() === trimmedQuery.toLowerCase()
  )

  return (
    <GlassCard as="section" className="p-5 sm:p-6">
      <SectionHeader
        title="1. Target Job Role"
        subtitle="Search or choose the role you are preparing for, or define a custom title"
        badge={
          <StatusBadge
            variant={error ? 'danger' : 'active'}
            label={
              selectedRolePreset === 'Custom Role'
                ? customRole.trim() || 'Custom Role'
                : selectedRolePreset
            }
          />
        }
      />

      {/* Search bar */}
      <div className="relative mt-5">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9BA7C0]"
          aria-hidden="true"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search roles (e.g., MERN, React, DevOps, Data Analyst)..."
          aria-label="Search job roles"
          className="w-full rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] py-2.5 pr-10 pl-10 text-sm text-[#F4F6FF] placeholder-[#9BA7C0]/70 transition focus:border-[#32C5F4] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear role search"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-[#9BA7C0] hover:bg-[#1B2540] hover:text-[#F4F6FF]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Quick use search query as custom role */}
      {trimmedQuery.length >= 2 && !hasExactPresetMatch && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#32C5F4]/25 bg-[#32C5F4]/10 px-3.5 py-2.5 text-xs">
          <span className="text-[#F4F6FF]">
            Want to practice for{' '}
            <strong className="text-[#32C5F4]">"{trimmedQuery}"</strong>?
          </span>
          <button
            type="button"
            onClick={() => {
              onSelectPreset('Custom Role')
              onChangeCustomRole(trimmedQuery)
            }}
            className="rounded-lg bg-[#32C5F4]/20 px-3 py-1 font-semibold text-[#32C5F4] transition hover:bg-[#32C5F4]/30"
          >
            Use as Custom Role
          </button>
        </div>
      )}

      {/* Role Cards Grid */}
      <div
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
        role="group"
        aria-label="Job role options"
      >
        {filteredRoles.map(({ id, label, category, icon: Icon }) => {
          const isSelected = selectedRolePreset === label
          return (
            <motion.button
              key={id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onSelectPreset(label)}
              aria-pressed={isSelected}
              className={`group relative flex min-h-[68px] items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-[#8157F5] bg-gradient-to-br from-[#8157F5]/20 to-[#32C5F4]/10 text-[#F4F6FF] ring-1 ring-[#8157F5]/45'
                  : 'border-[#F4F6FF]/8 bg-[#10182B]/80 text-[#9BA7C0] hover:border-[#32C5F4]/40 hover:bg-[#1B2540]/80 hover:text-[#F4F6FF]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors ${
                    isSelected
                      ? 'bg-[#8157F5]/25 text-[#32C5F4] ring-[#8157F5]/50'
                      : 'bg-[#151D32] text-[#9BA7C0] ring-[#F4F6FF]/8 group-hover:text-[#32C5F4]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#F4F6FF]">
                    {label}
                  </p>
                  <p className="text-[11px] text-[#9BA7C0]">{category}</p>
                </div>
              </div>

              {isSelected && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#8157F5] text-[#F4F6FF]">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              )}
            </motion.button>
          )
        })}
      </div>

      {/* Custom Role Input */}
      <AnimatePresence>
        {selectedRolePreset === 'Custom Role' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-xl border border-[#8157F5]/30 bg-[#10182B]/90 p-4">
              <label
                htmlFor="custom-role-input"
                className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]"
              >
                <PenTool className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
                <span>Custom Role Title</span>
                <span className="text-[#EF4444]">*</span>
              </label>
              <input
                id="custom-role-input"
                type="text"
                value={customRole}
                onChange={(e) => onChangeCustomRole(e.target.value)}
                maxLength={80}
                placeholder="e.g., AI/ML Engineer, Security Architect, QA Automation Lead"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'custom-role-error' : undefined}
                className={`mt-2 w-full rounded-xl border bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#F4F6FF] placeholder-[#9BA7C0]/60 focus:outline-none ${
                  error
                    ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                    : 'border-[#F4F6FF]/12 focus:border-[#32C5F4]'
                }`}
              />
              {error ? (
                <p
                  id="custom-role-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#EF4444]"
                >
                  {error}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-[#9BA7C0]">
                  Enter 2–80 characters describing your target role.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  )
}
