import { HelpCircle } from 'lucide-react'
import { useId, useState } from 'react'

export function InfoTooltip({ label, text }) {
  const [open, setOpen] = useState(false)
  const tooltipId = useId()

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[#9BA7C0] transition hover:bg-[#1B2540] hover:text-[#32C5F4]"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-40 mb-2 w-56 -translate-x-1/2 rounded-xl border border-[#F4F6FF]/15 bg-[#0B1020] px-3 py-2 text-[11px] leading-relaxed text-[#E2E8F8] shadow-2xl"
        >
          {text}
        </span>
      )}
    </span>
  )
}
