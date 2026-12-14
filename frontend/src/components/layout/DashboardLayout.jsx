import { MotionConfig, motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { fetchSystemSnapshot } from '../../services/healthService'
import { ToastProvider } from '../ui/ToastProvider'
import { MobileNavigation } from './MobileNavigation'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

const ROUTE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'AI interview readiness overview and quick launch studio',
  },
  '/interview/setup': {
    title: 'New Interview Setup',
    subtitle: 'Customize job role, experience, difficulty, and preferences',
  },
  '/interview/room': {
    title: 'Interview Room',
    subtitle: 'AI voice interviewer, live transcription, and personalized evaluation',
  },
  '/copilot': {
    title: 'AI Interview Copilot',
    subtitle: 'Practice assistant, answer structure builder, concept explainer, and learning plan',
  },
  '/demo': {
    title: 'Hackathon Demo Mode',
    subtitle: 'Guided presentation walkthrough using clearly labeled sample data',
  },
  '/voice-coach': {
    title: 'AI Speaking Coach',
    subtitle: 'Speaking speed, filler word analytics, pause timeline, and practice drills',
  },
  '/interviews/history': {
    title: 'Interview History',
    subtitle: 'Review past mock sessions, transcripts, and AI feedback',
  },
  '/evaluations': {
    title: 'AI Evaluation Report',
    subtitle: 'Weighted scoring, personalized feedback, and STAR analysis',
  },
  '/analytics': {
    title: 'Performance Analytics',
    subtitle: 'Longitudinal skill growth, domain mastery, and rubric scores',
  },
  '/resume-analyzer': {
    title: 'Resume Analyzer',
    subtitle: 'Role-fit extraction and tailored interview question mapping',
  },
  '/practice-library': {
    title: 'Practice Library',
    subtitle: 'Curated question banks and structured preparation guides',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Workspace preferences, AI adapter configuration, and diagnostics',
  },
  '/system-health': {
    title: 'System Diagnostics',
    subtitle: 'Live inspection of Express API, MongoDB health, and middleware',
  },
  '/architecture': {
    title: 'System Architecture',
    subtitle: 'Layered backend structure, security posture, and isolated AI service',
  },
}

export function DashboardLayout() {
  const location = useLocation()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [snapshot, setSnapshot] = useState(null)
  const [telemetryHistory, setTelemetryHistory] = useState([])
  const [isRefreshing, setIsRefreshing] = useState(false)

  const applySnapshot = useCallback((next) => {
    setSnapshot(next)
    setTelemetryHistory((prev) => {
      const entry = {
        time: new Date(next.checkedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        apiLatency: next.apiHealth.latencyMs,
        dbLatency: next.dbHealth.latencyMs,
      }
      return [...prev.slice(-9), entry]
    })
  }, [])

  const refreshStatus = useCallback(async () => {
    setIsRefreshing(true)
    try {
      const next = await fetchSystemSnapshot()
      applySnapshot(next)
    } finally {
      setIsRefreshing(false)
    }
  }, [applySnapshot])

  useEffect(() => {
    let cancelled = false
    fetchSystemSnapshot().then((next) => {
      if (!cancelled) {
        applySnapshot(next)
      }
    })
    return () => {
      cancelled = true
    }
  }, [applySnapshot])

  const isReportRoute = location.pathname.endsWith('/report')
  const isEvaluationRoute = location.pathname.endsWith('/evaluations')

  const meta =
    ROUTE_META[location.pathname] ||
    (isReportRoute
      ? {
          title: 'Final Interview Report',
          subtitle: 'Overall score, category analytics, practice plan, and PDF export',
        }
      : isEvaluationRoute
        ? {
            title: 'AI Evaluation Report',
            subtitle: 'Question-level AI scoring, feedback, and STAR analysis',
          }
        : {
            title: 'InterviewIQ AI',
            subtitle: 'Intelligent Technical Interview Coaching Platform',
          })

  const backendOnline = Boolean(snapshot?.apiHealth?.ok)
  const dbConnected = Boolean(
    snapshot?.dbHealth?.ok && snapshot?.dbHealth?.data?.data?.connected
  )
  const aiStatus = snapshot?.apiInfo?.data?.data?.ai || {}

  useEffect(() => {
    document.title = `${meta.title} · InterviewIQ AI`
  }, [meta.title])

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <div className="relative flex min-h-screen w-full overflow-x-clip bg-[#0B1020] text-[#F4F6FF]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#8157F5] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#F4F6FF]"
        >
          Skip to main content
        </a>

        {/* Lightweight static ambient background gradients (avoids heavy GPU blur repaints) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
        >
          <div className="bg-grid-pattern absolute inset-0 opacity-65" />
          <div className="absolute -top-44 right-1/5 h-[420px] w-[420px] rounded-full bg-[#8157F5]/12 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 h-[360px] w-[360px] rounded-full bg-[#32C5F4]/9 blur-3xl" />
        </div>

        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          backendOnline={backendOnline}
          aiProvider={aiStatus.provider}
        />

        <MobileNavigation
          drawerOpen={mobileDrawerOpen}
          onOpenDrawer={() => setMobileDrawerOpen(true)}
          onCloseDrawer={() => setMobileDrawerOpen(false)}
          backendOnline={backendOnline}
          aiProvider={aiStatus.provider}
        />

        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <Topbar
            title={meta.title}
            subtitle={meta.subtitle}
            onOpenMobileMenu={() => setMobileDrawerOpen(true)}
            onRefresh={refreshStatus}
            isRefreshing={isRefreshing}
            backendOnline={backendOnline}
            dbConnected={dbConnected}
            lastChecked={snapshot?.checkedAt}
          />

          <main
            id="main-content"
            className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-10 lg:px-8"
          >
            {location.pathname !== '/' && (
              <nav
                aria-label="Breadcrumb"
                className="mb-4 flex items-center gap-1.5 text-xs text-[#9BA7C0]"
              >
                <Link to="/" className="transition hover:text-[#32C5F4]">
                  Dashboard
                </Link>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-medium text-[#F4F6FF]">{meta.title}</span>
              </nav>
            )}

            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet
                context={{
                  snapshot,
                  telemetryHistory,
                  isRefreshing,
                  refreshStatus,
                }}
              />
            </motion.div>
          </main>
        </div>
      </div>
      </ToastProvider>
    </MotionConfig>
  )
}
