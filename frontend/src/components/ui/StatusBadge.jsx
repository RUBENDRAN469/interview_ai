const VARIANT_STYLES = {
  online: 'border-[#22C55E]/30 bg-[#22C55E]/12 text-[#22C55E]',
  connected: 'border-[#22C55E]/30 bg-[#22C55E]/12 text-[#22C55E]',
  success: 'border-[#22C55E]/30 bg-[#22C55E]/12 text-[#22C55E]',
  degraded: 'border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[#F59E0B]',
  warning: 'border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[#F59E0B]',
  offline: 'border-[#EF4444]/30 bg-[#EF4444]/12 text-[#EF4444]',
  danger: 'border-[#EF4444]/30 bg-[#EF4444]/12 text-[#EF4444]',
  isolated: 'border-[#32C5F4]/30 bg-[#32C5F4]/12 text-[#32C5F4]',
  active: 'border-[#8157F5]/40 bg-[#8157F5]/16 text-[#D6C7FF]',
  planned: 'border-[#9BA7C0]/25 bg-[#1B2540]/80 text-[#9BA7C0]',
}

const DOT_STYLES = {
  online: 'bg-[#22C55E]',
  connected: 'bg-[#22C55E]',
  success: 'bg-[#22C55E]',
  degraded: 'bg-[#F59E0B]',
  warning: 'bg-[#F59E0B]',
  offline: 'bg-[#EF4444]',
  danger: 'bg-[#EF4444]',
  isolated: 'bg-[#32C5F4]',
  active: 'bg-[#8157F5]',
  planned: 'bg-[#9BA7C0]',
}

export function StatusBadge({ variant = 'planned', label, pulse = false, className = '' }) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.planned
  const dot = DOT_STYLES[variant] || DOT_STYLES.planned

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wide whitespace-nowrap ${style} ${className}`}
    >
      <span className="relative flex h-2 w-2 shrink-0">
        {pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dot}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${dot}`} />
      </span>
      <span>{label}</span>
    </span>
  )
}
