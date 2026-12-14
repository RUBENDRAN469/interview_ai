import { GlassCard } from './GlassCard'

const ACCENT_MAP = {
  violet: {
    iconWrap: 'bg-[#8157F5]/14 text-[#8157F5] ring-[#8157F5]/25',
    hoverBorder: 'hover:border-[#8157F5]/40',
  },
  cyan: {
    iconWrap: 'bg-[#32C5F4]/14 text-[#32C5F4] ring-[#32C5F4]/25',
    hoverBorder: 'hover:border-[#32C5F4]/40',
  },
  success: {
    iconWrap: 'bg-[#22C55E]/14 text-[#22C55E] ring-[#22C55E]/25',
    hoverBorder: 'hover:border-[#22C55E]/35',
  },
  warning: {
    iconWrap: 'bg-[#F59E0B]/14 text-[#F59E0B] ring-[#F59E0B]/25',
    hoverBorder: 'hover:border-[#F59E0B]/35',
  },
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  badge,
  accent = 'violet',
  delay = 0,
}) {
  const theme = ACCENT_MAP[accent] || ACCENT_MAP.violet

  return (
    <GlassCard
      hover
      delay={delay}
      className={`p-5 ${theme.hoverBorder}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${theme.iconWrap}`}
        >
          {Icon ? <Icon className="h-5 w-5" aria-hidden="true" /> : null}
        </div>
        {badge}
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[#9BA7C0]">
          {label}
        </p>
        <p className="mt-1.5 text-2xl font-bold tracking-tight text-[#F4F6FF] sm:text-[26px]">
          {value}
        </p>
        {subtext && (
          <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
            {subtext}
          </p>
        )}
      </div>
    </GlassCard>
  )
}
