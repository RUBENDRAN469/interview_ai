import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  ChevronDown,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../../services/apiClient'
import { StatusBadge } from '../ui/StatusBadge'

export function Topbar({
  title,
  subtitle,
  onOpenMobileMenu,
  onRefresh,
  isRefreshing,
  backendOnline,
  dbConnected,
  lastChecked,
}) {
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const notifRef = useRef(null)
  const profileRef = useRef(null)

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        setProfileOpen(false)
      }
    }
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const notifications = [
    {
      id: 'api',
      title: backendOnline ? 'Backend API Operational' : 'Backend API Unreachable',
      detail: backendOnline
        ? 'Express server health check returned 200 OK.'
        : `Start the configured backend server (${API_BASE_URL}) to stream telemetry.`,
      tone: backendOnline ? 'text-[#22C55E]' : 'text-[#EF4444]',
    },
    {
      id: 'db',
      title: dbConnected ? 'MongoDB Connected' : 'MongoDB Not Connected',
      detail: dbConnected
        ? 'Database ping probe succeeded.'
        : 'Configure a database connection on the server to enable persistence.',
      tone: dbConnected ? 'text-[#22C55E]' : 'text-[#F59E0B]',
    },
    {
      id: 'm2',
      title: 'Temporary Session Mode Active',
      detail: 'Configure an AI provider key on the backend server for live AI evaluations.',
      tone: 'text-[#32C5F4]',
    },
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-[#F4F6FF]/8 bg-[#0B1020]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Drawer Button + Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F4F6FF]/10 bg-[#151D32] text-[#F4F6FF] transition hover:border-[#8157F5]/50 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-[#F4F6FF] sm:text-xl">
              {title}
            </h1>
            {subtitle && (
              <p className="hidden truncate text-xs text-[#9BA7C0] sm:block">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right: Backend Status, Refresh, Notifications, Profile */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <Link
            to="/system-health"
            aria-label="Inspect system health"
            className="hidden sm:inline-flex"
          >
            <StatusBadge
              variant={backendOnline ? 'online' : 'offline'}
              label={backendOnline ? 'API Online' : 'API Offline'}
              pulse={backendOnline}
            />
          </Link>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Refresh backend status"
            title={
              lastChecked
                ? `Last checked at ${new Date(lastChecked).toLocaleTimeString()}`
                : 'Refresh live status'
            }
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#F4F6FF]/10 bg-[#151D32] px-3 text-xs font-medium text-[#F4F6FF] transition hover:border-[#32C5F4]/45 hover:bg-[#1B2540] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#32C5F4] ${
                isRefreshing ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
            <span className="hidden md:inline">
              {isRefreshing ? 'Checking...' : 'Sync'}
            </span>
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev)
                setProfileOpen(false)
              }}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#F4F6FF]/10 bg-[#151D32] text-[#F4F6FF] transition hover:border-[#8157F5]/50 hover:bg-[#1B2540]"
            >
              <Bell className="h-4 w-4 text-[#9BA7C0]" aria-hidden="true" />
              <span
                aria-hidden="true"
                className={`absolute top-2.5 right-2.5 h-2 w-2 rounded-full ${
                  backendOnline ? 'bg-[#32C5F4]' : 'bg-[#EF4444]'
                }`}
              />
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  role="region"
                  aria-label="System notifications"
                  className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#F4F6FF]/12 bg-[#151D32] p-3 shadow-2xl shadow-black/50 sm:w-80"
                >
                  <div className="flex items-center justify-between border-b border-[#F4F6FF]/8 pb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#F4F6FF]">
                      Platform Status Alerts
                    </span>
                    <Link
                      to="/system-health"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-medium text-[#32C5F4] hover:underline"
                    >
                      Diagnostics
                    </Link>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {notifications.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#F4F6FF]/6 bg-[#10182B] p-2.5"
                      >
                        <p className={`text-xs font-semibold ${item.tone}`}>
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#9BA7C0]">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile Area */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev)
                setNotifOpen(false)
              }}
              aria-label="User workspace menu"
              aria-expanded={profileOpen}
              className="flex h-10 items-center gap-2.5 rounded-xl border border-[#F4F6FF]/10 bg-[#151D32] px-2.5 transition hover:border-[#8157F5]/50 hover:bg-[#1B2540]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#8157F5] to-[#32C5F4] text-xs font-bold text-[#F4F6FF]">
                IQ
              </span>
              <span className="hidden text-left md:block">
                <span className="block text-xs font-semibold leading-tight text-[#F4F6FF]">
                  Candidate Studio
                </span>
                <span className="block text-[10px] leading-tight text-[#9BA7C0]">
                  Practice Studio
                </span>
              </span>
              <ChevronDown
                className="hidden h-3.5 w-3.5 text-[#9BA7C0] md:block"
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  role="menu"
                  aria-label="Workspace menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#F4F6FF]/12 bg-[#151D32] p-2 shadow-2xl shadow-black/50"
                >
                  <div className="border-b border-[#F4F6FF]/8 px-2.5 py-2">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
                      <User className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
                      Guest Candidate
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#9BA7C0]">
                      Temporary unauthenticated session mode
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <Link
                      to="/settings"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#F4F6FF] transition hover:bg-[#1B2540]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#8157F5]" aria-hidden="true" />
                      Workspace Settings
                    </Link>
                    <Link
                      to="/system-health"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[#F4F6FF] transition hover:bg-[#1B2540]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
                      System Diagnostics
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  )
}
