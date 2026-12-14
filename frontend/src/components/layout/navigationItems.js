import {
  BarChart3,
  BookOpen,
  Bot,
  FileText,
  History,
  LayoutDashboard,
  Mic,
  PlayCircle,
  PlusCircle,
  Settings,
} from 'lucide-react'

export const SIDEBAR_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/interview/setup', label: 'New Interview', icon: PlusCircle },
  { to: '/copilot', label: 'AI Copilot', icon: Bot },
  { to: '/voice-coach', label: 'Speaking Coach', icon: Mic },
  { to: '/interviews/history', label: 'Interview History', icon: History },
  { to: '/analytics', label: 'Performance Analytics', icon: BarChart3 },
  { to: '/resume-analyzer', label: 'Resume Analyzer', icon: FileText },
  { to: '/practice-library', label: 'Practice Library', icon: BookOpen },
  { to: '/demo', label: 'Demo Mode', icon: PlayCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
]
