import { ArrowLeft } from 'lucide-react'
import { GlassCard } from '../components/ui/GlassCard'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { StatusBadge } from '../components/ui/StatusBadge'

export function NotFoundPage() {
  return (
    <GlassCard className="flex min-h-[56vh] flex-col items-center justify-center p-8 text-center">
      <StatusBadge variant="active" label="404 · Route Not Found" />
      <h2 className="mt-4 text-2xl font-bold text-[#F4F6FF]">
        Page not found in InterviewIQ AI
      </h2>
      <p className="mt-2 max-w-md text-sm text-[#9BA7C0]">
        The requested route does not exist. Return to the dashboard to explore
        interview tracks, live diagnostics, and your coaching studio.
      </p>
      <div className="mt-6">
        <PrimaryButton to="/">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </PrimaryButton>
      </div>
    </GlassCard>
  )
}
