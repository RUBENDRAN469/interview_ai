import { Activity, Cpu, Database, Layers } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { GlassCard } from '../components/ui/GlassCard'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'

export function SettingsPage() {
  const { snapshot } = useOutletContext()
  const apiOnline = Boolean(snapshot?.apiHealth?.ok)
  const dbConnected = Boolean(
    snapshot?.dbHealth?.ok && snapshot?.dbHealth?.data?.data?.connected
  )
  const aiMeta = snapshot?.apiInfo?.data?.data?.ai || {}

  return (
    <div className="space-y-6">
      <GlassCard className="p-6 sm:p-8">
        <SectionHeader
          title="Workspace & Platform Settings"
          subtitle="Live backend adapter status, diagnostics, and platform architecture"
          badge={<StatusBadge variant="active" label="Production Ready" />}
          className="mb-6"
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-5">
            <div className="flex items-center justify-between">
              <Activity className="h-5 w-5 text-[#32C5F4]" aria-hidden="true" />
              <StatusBadge
                variant={apiOnline ? 'online' : 'offline'}
                label={apiOnline ? 'Online' : 'Offline'}
              />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F6FF]">
              Express API Gateway
            </h3>
            <p className="mt-1 text-xs text-[#9BA7C0]">
              Connected via Axios to backend health and metadata endpoints.
            </p>
          </div>

          <div className="rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-5">
            <div className="flex items-center justify-between">
              <Database className="h-5 w-5 text-[#8157F5]" aria-hidden="true" />
              <StatusBadge
                variant={dbConnected ? 'connected' : 'warning'}
                label={dbConnected ? 'Connected' : 'Disconnected'}
              />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F6FF]">
              MongoDB Persistence
            </h3>
            <p className="mt-1 text-xs text-[#9BA7C0]">
              {dbConnected
                ? 'Database connection active.'
                : 'Configure a database connection string on the server when ready.'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#F4F6FF]/8 bg-[#10182B]/80 p-5">
            <div className="flex items-center justify-between">
              <Cpu className="h-5 w-5 text-[#32C5F4]" aria-hidden="true" />
              <StatusBadge
                variant="isolated"
                label={aiMeta.configured ? 'Configured' : 'Standby'}
              />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F6FF]">
              Isolated AI Adapter
            </h3>
            <p className="mt-1 text-xs text-[#9BA7C0]">
              Provider: <span className="font-mono text-[#F4F6FF]">{aiMeta.provider || 'unconfigured'}</span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#F4F6FF]/8 pt-5">
          <SecondaryButton to="/system-health">
            <Activity className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
            <span>Open System Diagnostics</span>
          </SecondaryButton>
          <SecondaryButton to="/architecture">
            <Layers className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
            <span>View Backend Architecture</span>
          </SecondaryButton>
        </div>
      </GlassCard>
    </div>
  )
}
