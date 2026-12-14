export function LoadingSkeleton({ variant = 'card', count = 1, className = '' }) {
  const items = Array.from({ length: count })

  if (variant === 'row') {
    return (
      <div className={`space-y-3 ${className}`} aria-busy="true" aria-label="Loading content">
        {items.map((_, index) => (
          <div
            key={index}
            className="flex animate-pulse items-center justify-between gap-4 rounded-xl border border-[#F4F6FF]/6 bg-[#151D32]/70 p-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-[#1B2540]" />
              <div className="space-y-2">
                <div className="h-3.5 w-36 rounded bg-[#1B2540]" />
                <div className="h-2.5 w-24 rounded bg-[#1B2540]/70" />
              </div>
            </div>
            <div className="h-6 w-20 rounded-full bg-[#1B2540]" />
          </div>
        ))}
      </div>
    )
  }

  if (variant === 'chart') {
    return (
      <div
        className={`animate-pulse rounded-2xl border border-[#F4F6FF]/8 bg-[#151D32]/80 p-6 ${className}`}
        aria-busy="true"
        aria-label="Loading chart"
      >
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 w-44 rounded bg-[#1B2540]" />
            <div className="h-3 w-64 rounded bg-[#1B2540]/70" />
          </div>
          <div className="h-6 w-24 rounded-full bg-[#1B2540]" />
        </div>
        <div className="mt-6 h-52 w-full rounded-xl bg-[#10182B]" />
      </div>
    )
  }

  return (
    <>
      {items.map((_, index) => (
        <div
          key={index}
          aria-busy="true"
          aria-label="Loading statistic"
          className={`animate-pulse rounded-2xl border border-[#F4F6FF]/8 bg-[#151D32]/80 p-5 ${className}`}
        >
          <div className="flex items-start justify-between">
            <div className="h-11 w-11 rounded-xl bg-[#1B2540]" />
            <div className="h-6 w-20 rounded-full bg-[#1B2540]" />
          </div>
          <div className="mt-4 space-y-2.5">
            <div className="h-3 w-24 rounded bg-[#1B2540]/80" />
            <div className="h-7 w-16 rounded bg-[#1B2540]" />
            <div className="h-3 w-36 rounded bg-[#1B2540]/70" />
          </div>
        </div>
      ))}
    </>
  )
}
