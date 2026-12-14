import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { useCallback, useState } from 'react'
import { ToastContext } from './toastContext'

let toastSeq = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const shouldReduceMotion = useReducedMotion()

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const showToast = useCallback(
    ({ title, description = '', variant = 'info', durationMs = 3400 }) => {
      toastSeq += 1
      const id = `toast_${toastSeq}`
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }])
      if (durationMs > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id))
        }, durationMs)
      }
    },
    []
  )

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-3 bottom-20 z-50 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 sm:right-5 sm:bottom-5"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const Icon =
              toast.variant === 'success'
                ? CheckCircle2
                : toast.variant === 'warning' || toast.variant === 'error'
                  ? AlertTriangle
                  : Info
            const toneClass =
              toast.variant === 'success'
                ? 'border-[#22C55E]/40 text-[#22C5F4]'
                : toast.variant === 'error'
                  ? 'border-[#EF4444]/40 text-[#EF4444]'
                  : toast.variant === 'warning'
                    ? 'border-[#F59E0B]/40 text-[#F59E0B]'
                    : 'border-[#32C5F4]/40 text-[#32C5F4]'

            return (
              <motion.div
                key={toast.id}
                role="status"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border bg-[#151D32]/95 p-3.5 shadow-2xl shadow-black/50 backdrop-blur-md ${toneClass}`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#F4F6FF]">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#9BA7C0]">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-[#9BA7C0] transition hover:bg-[#1B2540] hover:text-[#F4F6FF]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
