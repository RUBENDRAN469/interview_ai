import { BookOpen, Bot, Compass, Layers, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { AnswerStructureBuilder } from '../components/copilot/AnswerStructureBuilder'
import { CopilotChatPanel } from '../components/copilot/CopilotChatPanel'
import { PersonalizedLearningPanel } from '../components/copilot/PersonalizedLearningPanel'
import { TechnicalExplainerPanel } from '../components/copilot/TechnicalExplainerPanel'
import { GlassCard } from '../components/ui/GlassCard'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'

const TABS = [
  { id: 'chat', label: 'Copilot Chat', icon: Bot },
  { id: 'structure', label: 'Answer Structure Builder', icon: Layers },
  { id: 'explainer', label: 'Technical Concept Explainer', icon: BookOpen },
  { id: 'learning', label: 'Personalized Learning Plan', icon: Compass },
]

export function CopilotPage() {
  const [activeTab, setActiveTab] = useState('chat')
  const [followUpQuestionForChat, setFollowUpQuestionForChat] = useState(null)

  function handlePracticeFollowUp(promptText) {
    setFollowUpQuestionForChat({
      questionPrompt: promptText,
      category: 'Technical',
      difficulty: 'Intermediate',
    })
    setActiveTab('chat')
  }

  return (
    <div className="space-y-6">
      <GlassCard className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <SectionHeader
            title="AI Interview Copilot & Learning Assistant"
            subtitle="Prepare stronger answers, master technical concepts, structure stories truthfully, and follow score-driven study plans."
            badge={<StatusBadge variant="isolated" label="Practice & Study Workspace" />}
          />
          <div className="flex items-center gap-2 rounded-xl border border-[#22C55E]/25 bg-[#22C55E]/8 px-3 py-2 text-xs text-[#E2E8F8]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <span>Built for practice &amp; learning — never covert live interview assistance.</span>
          </div>
        </div>

        <div
          className="mt-5 flex flex-wrap gap-2 border-t border-[#F4F6FF]/8 pt-4"
          role="tablist"
          aria-label="Copilot tools"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isSelected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  isSelected
                    ? 'border-[#32C5F4] bg-[#32C5F4]/15 text-[#F4F6FF]'
                    : 'border-[#F4F6FF]/10 bg-[#10182B] text-[#9BA7C0] hover:border-[#F4F6FF]/20 hover:text-[#F4F6FF]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </GlassCard>

      {activeTab === 'chat' && (
        <CopilotChatPanel questionContext={followUpQuestionForChat} />
      )}

      {activeTab === 'structure' && <AnswerStructureBuilder />}

      {activeTab === 'explainer' && (
        <TechnicalExplainerPanel onAskCopilotFollowUp={handlePracticeFollowUp} />
      )}

      {activeTab === 'learning' && <PersonalizedLearningPanel />}
    </div>
  )
}
