import { Cpu, Database, Layers, ShieldAlert } from 'lucide-react'
import { SectionCard } from '../components/ui/SectionCard'
import { StatusBadge } from '../components/ui/StatusBadge'

const BACKEND_LAYERS = [
  {
    layer: 'Routes & Validators',
    path: 'backend/src/routes · backend/src/validators',
    description:
      'Express routers paired with Zod request validation middleware to enforce clean contracts before controllers execute.',
  },
  {
    layer: 'Controllers & Services',
    path: 'backend/src/controllers · backend/src/services',
    description:
      'Thin HTTP controllers delegating business logic, health diagnostics, and telemetry aggregation to testable service modules.',
  },
  {
    layer: 'Models & Database Config',
    path: 'backend/src/models · backend/src/config/database.js',
    description:
      'Mongoose connection lifecycle management with graceful startup, readiness inspection, and foundational schemas.',
  },
  {
    layer: 'Security & Error Pipeline',
    path: 'backend/src/middleware',
    description:
      'Helmet security headers, strict CORS allowlisting, API rate limiting, 404 handling, and centralized error normalization.',
  },
]

export function ArchitecturePage() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard
          title="Layered Express Architecture"
          subtitle="Separation of concerns for scalable AI interview workflows"
          action={<StatusBadge variant="active" label="Production Ready" />}
        >
          <div className="space-y-3">
            {BACKEND_LAYERS.map((item) => (
              <div
                key={item.layer}
                className="rounded-xl border border-[#F4F6FF]/8 bg-[#0B1020]/60 p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FF]">
                  <Layers className="h-4 w-4 text-[#8157F5]" />
                  <span>{item.layer}</span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-[#32C5F4]">
                  {item.path}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="space-y-6">
          <SectionCard
            title="Isolated AI Service Boundary"
            subtitle="Provider-agnostic adapter pattern for OpenAI, Gemini, and Anthropic"
            action={<StatusBadge variant="isolated" label="Decoupled" />}
          >
            <div className="space-y-3 text-xs leading-relaxed text-slate-300">
              <div className="flex items-start gap-3 rounded-xl border border-[#32C5F4]/20 bg-[#32C5F4]/8 p-4">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#32C5F4]" />
                <div>
                  <p className="font-semibold text-[#F4F6FF]">
                    Zero Hardcoded Keys or Vendor Lock-In
                  </p>
                  <p className="mt-1 text-slate-400">
                    All LLM interactions live behind{' '}
                    <code className="text-[#32C5F4]">
                      backend/src/services/ai
                    </code>{' '}
                    using a provider interface and an unconfigured standby
                    adapter until provider credentials are supplied via
                    environment variables.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#F4F6FF]/8 bg-[#0B1020]/60 p-4">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#8157F5]" />
                <div>
                  <p className="font-semibold text-[#F4F6FF]">
                    Server-Side Security & Privacy Boundaries
                  </p>
                  <p className="mt-1 text-slate-400">
                    AI keys stay strictly on the server, uploads validate magic bytes
                    in memory, and unauthenticated MVP sessions are isolated via
                    session ownership tokens.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#F4F6FF]/8 bg-[#0B1020]/60 p-4">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#32C5F4]" />
                <div>
                  <p className="font-semibold text-[#F4F6FF]">
                    Observability First
                  </p>
                  <p className="mt-1 text-slate-400">
                    Database readiness is reported truthfully via{' '}
                    <code className="text-[#32C5F4]">
                      GET /api/health/database
                    </code>{' '}
                    without masking disconnected or unconfigured states.
                  </p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
