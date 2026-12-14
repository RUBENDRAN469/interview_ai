import { motion } from 'framer-motion'
import {
  Activity,
  Cpu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { SIDEBAR_NAV_ITEMS } from './navigationItems'

export function Sidebar({
  collapsed,
  onToggleCollapse,
  backendOnline,
  aiProvider,
}) {
  return (
    <motion.aside
      aria-label="Desktop sidebar navigation"
      initial={false}
      animate={{ width: collapsed ? 84 : 272 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-20 hidden shrink-0 border-r border-[#F4F6FF]/8 bg-[#10182B]/95 lg:block"
    >
      <div className="sticky top-0 flex h-screen flex-col justify-between p-3.5">
        <div>
          {/* Brand + Collapse Control */}
          <div
            className={`flex items-center ${
              collapsed ? 'flex-col gap-3' : 'justify-between px-1.5'
            } py-1.5`}
          >
            <NavLink
              to="/"
              className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-[#32C5F4]"
              aria-label="InterviewIQ AI Home"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8157F5] to-[#32C5F4] shadow-lg shadow-[#8157F5]/25">
                <Cpu className="h-5 w-5 text-[#F4F6FF]" aria-hidden="true" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <span className="block truncate text-base font-bold tracking-tight text-[#F4F6FF]">
                    InterviewIQ{' '}
                    <span className="bg-gradient-to-r from-[#8157F5] to-[#32C5F4] bg-clip-text text-transparent">
                      AI
                    </span>
                  </span>
                  <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#9BA7C0]">
                    AI Coaching Studio
                  </span>
                </div>
              )}
            </NavLink>

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F4F6FF]/10 bg-[#151D32] text-[#9BA7C0] transition hover:border-[#8157F5]/50 hover:text-[#F4F6FF]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Primary Links */}
          <nav className="mt-7 space-y-1.5" aria-label="Primary Navigation">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-widest text-[#9BA7C0]/70">
                Workspace
              </p>
            )}

            {SIDEBAR_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                aria-label={label}
                className={({ isActive }) =>
                  `group relative flex items-center ${
                    collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
                  } min-h-[42px] rounded-xl py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#8157F5]/24 to-[#32C5F4]/10 text-[#F4F6FF] ring-1 ring-[#8157F5]/45'
                      : 'text-[#9BA7C0] hover:bg-[#151D32] hover:text-[#F4F6FF]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && !collapsed && (
                      <motion.span
                        layoutId="sidebarActiveBar"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-[#8157F5] to-[#32C5F4]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive
                          ? 'text-[#32C5F4]'
                          : 'text-[#9BA7C0] group-hover:text-[#32C5F4]'
                      }`}
                      aria-hidden="true"
                    />
                    {!collapsed && <span className="truncate">{label}</span>}

                    {/* Tooltip when collapsed */}
                    {collapsed && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg border border-[#F4F6FF]/12 bg-[#1B2540] px-2.5 py-1.5 text-xs font-medium text-[#F4F6FF] opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                      >
                        {label}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom System Telemetry Link */}
        <NavLink
          to="/system-health"
          aria-label="System Health Diagnostics"
          className={({ isActive }) =>
            `group relative flex items-center ${
              collapsed ? 'justify-center p-2.5' : 'gap-3 p-3.5'
            } rounded-2xl border transition-all duration-150 ${
              isActive
                ? 'border-[#32C5F4]/45 bg-[#151D32]'
                : 'border-[#F4F6FF]/8 bg-[#151D32]/85 hover:border-[#8157F5]/40'
            }`
          }
        >
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1020] text-[#32C5F4]">
            <Activity className="h-4 w-4" aria-hidden="true" />
            <span
              className={`absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#151D32] ${
                backendOnline ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
              }`}
            />
          </div>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#F4F6FF]">
                {backendOnline ? 'API Connected' : 'API Offline'}
              </p>
              <p className="truncate font-mono text-[11px] text-[#9BA7C0]">
                AI: {aiProvider || 'unconfigured'}
              </p>
            </div>
          )}

          {collapsed && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg border border-[#F4F6FF]/12 bg-[#1B2540] px-2.5 py-1.5 text-xs font-medium text-[#F4F6FF] opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              System Health ({backendOnline ? 'Online' : 'Offline'})
            </span>
          )}
        </NavLink>
      </div>
    </motion.aside>
  )
}
