import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { LoadingSkeleton } from './components/ui/LoadingSkeleton'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
)
const InterviewSetupPage = lazy(() =>
  import('./pages/InterviewSetupPage').then((m) => ({
    default: m.InterviewSetupPage,
  }))
)
const InterviewRoomPage = lazy(() =>
  import('./pages/InterviewRoomPage').then((m) => ({
    default: m.InterviewRoomPage,
  }))
)
const VoiceCoachPage = lazy(() =>
  import('./pages/VoiceCoachPage').then((m) => ({ default: m.VoiceCoachPage }))
)
const CopilotPage = lazy(() =>
  import('./pages/CopilotPage').then((m) => ({ default: m.CopilotPage }))
)
const DemoModePage = lazy(() =>
  import('./pages/DemoModePage').then((m) => ({ default: m.DemoModePage }))
)
const InterviewHistoryPage = lazy(() =>
  import('./pages/InterviewHistoryPage').then((m) => ({
    default: m.InterviewHistoryPage,
  }))
)
const EvaluationReportPage = lazy(() =>
  import('./pages/EvaluationReportPage').then((m) => ({
    default: m.EvaluationReportPage,
  }))
)
const InterviewFinalReportPage = lazy(() =>
  import('./pages/InterviewFinalReportPage').then((m) => ({
    default: m.InterviewFinalReportPage,
  }))
)
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
)
const ResumeAnalyzerPage = lazy(() =>
  import('./pages/ResumeAnalyzerPage').then((m) => ({
    default: m.ResumeAnalyzerPage,
  }))
)
const PracticeLibraryPage = lazy(() =>
  import('./pages/PracticeLibraryPage').then((m) => ({
    default: m.PracticeLibraryPage,
  }))
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
)
const SystemHealthPage = lazy(() =>
  import('./pages/SystemHealthPage').then((m) => ({
    default: m.SystemHealthPage,
  }))
)
const ArchitecturePage = lazy(() =>
  import('./pages/ArchitecturePage').then((m) => ({
    default: m.ArchitecturePage,
  }))
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
)

function LegacyNewInterviewRedirect() {
  const location = useLocation()
  return <Navigate to={`/interview/setup${location.search}`} replace />
}

function RouteFallback() {
  return (
    <div className="space-y-4">
      <LoadingSkeleton variant="chart" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <LoadingSkeleton variant="card" count={4} />
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/interview/setup" element={<InterviewSetupPage />} />
            <Route path="/interview/room" element={<InterviewRoomPage />} />
            <Route path="/copilot" element={<CopilotPage />} />
            <Route path="/demo" element={<DemoModePage />} />
            <Route path="/voice-coach" element={<VoiceCoachPage />} />
            <Route path="/interviews/new" element={<LegacyNewInterviewRedirect />} />
            <Route path="/interviews/history" element={<InterviewHistoryPage />} />
            <Route
              path="/interviews/:interviewId/evaluations"
              element={<EvaluationReportPage />}
            />
            <Route
              path="/interviews/:interviewId/report"
              element={<InterviewFinalReportPage />}
            />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/resume-analyzer" element={<ResumeAnalyzerPage />} />
            <Route path="/practice-library" element={<PracticeLibraryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/system-health" element={<SystemHealthPage />} />
            <Route path="/architecture" element={<ArchitecturePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
