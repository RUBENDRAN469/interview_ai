import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Cpu,
  History,
  LayoutDashboard,
  Menu,
  PlusCircle,
  X,
} from 'lucide-react'
import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { SIDEBAR_NAV_ITEMS } from './navigationItems'

const MOBILE_BOTTOM_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/interview/setup', label: 'Interview', icon: PlusCircle },
  { to: '/interviews/history', label: 'History', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
]

export function MobileNavigation({
  drawerOpen,
  onOpenDrawer,
  onCloseDrawer,
  backendOnline,
  aiProvider,
}) {
  useEffect(() => {
    if (!drawerOpen) return
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onCloseDrawer()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [drawerOpen, onCloseDrawer])

  return (
    <>
      {/* Mobile & Tablet Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation drawer"
          >
            <motion.button
              type="button"
              aria-label="Close navigation overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onCloseDrawer}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-76 max-w-[85vw] flex-col justify-between border-r border-[#F4F6FF]/10 bg-[#10182B] p-4 shadow-2xl"
            >
              <div className="overflow-y-auto">
                <div className="flex items-center justify-between px-1 py-1.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8157F5] to-[#32C5F4] shadow-lg shadow-[#8157F5]/20">
                      <Cpu className="h-5 w-5 text-[#F4F6FF]" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="block text-base font-bold tracking-tight text-[#F4F6FF]">
                        InterviewIQ{' '}
                        <span className="text-[#32C5F4]">AI</span>
                      </span>
                      <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#9BA7C0]">
                        AI Coaching Studio
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onCloseDrawer}
                    aria-label="Close navigation menu"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F4F6FF]/10 bg-[#151D32] text-[#9BA7C0] hover:text-[#F4F6FF]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <nav className="mt-6 space-y-1.5" aria-label="Mobile Drawer Navigation">
                  {SIDEBAR_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      onClick={onCloseDrawer}
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                          isActive
                            ? 'bg-gradient-to-r from-[#8157F5]/25 to-[#32C5F4]/10 text-[#F4F6FF] ring-1 ring-[#8157F5]/45'
                            : 'text-[#9BA7C0] hover:bg-[#151D32] hover:text-[#F4F6FF]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[#32C5F4]" aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </nav>
              </div>

              <NavLink
                to="/system-health"
                onClick={onCloseDrawer}
                className="mt-4 flex items-center gap-3 rounded-2xl border border-[#F4F6FF]/8 bg-[#151D32] p-3.5"
              >
                <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1020] text-[#32C5F4]">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  <span
                    className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#151D32] ${
                      backendOnline ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                    }`}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F6FF]">
                    {backendOnline ? 'Backend API Online' : 'Backend API Offline'}
                  </p>
                  <p className="truncate font-mono text-[11px] text-[#9BA7C0]">
                    AI: {aiProvider || 'unconfigured'}
                  </p>
                </div>
              </NavLink>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#F4F6FF]/10 bg-[#10182B]/95 px-2 py-1.5 backdrop-blur-lg md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {MOBILE_BOTTOM_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'bg-[#8157F5]/18 text-[#F4F6FF]'
                    : 'text-[#9BA7C0] hover:text-[#F4F6FF]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-[#32C5F4]' : 'text-[#9BA7C0]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="More navigation items"
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium text-[#9BA7C0] transition hover:text-[#F4F6FF]"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  )
}
