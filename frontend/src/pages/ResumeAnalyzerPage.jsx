import { motion } from 'framer-motion'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Bot,
  Briefcase,
  CheckCircle2,
  Code2,
  Cpu,
  FileText,
  FolderGit2,
  GraduationCap,
  Layers,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { JobMatchPanel } from '../components/resume/JobMatchPanel'
import { PersonalizedQuestionPreviewCard } from '../components/resume/PersonalizedQuestionPreviewCard'
import { GlassCard } from '../components/ui/GlassCard'
import { PrimaryButton } from '../components/ui/PrimaryButton'
import { SecondaryButton } from '../components/ui/SecondaryButton'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  loadDraftConfig,
  loadResumeAnalysisSession,
  saveDraftConfig,
  saveResumeAnalysisSession,
} from '../features/interviewSetup/storage'
import {
  formatFileSize,
  validateResumeFile,
} from '../features/interviewSetup/validation'
import {
  analyzeResumeFile,
  clearServerResumeAnalysis,
} from '../services/resumeService'

function TagGroup({ title, icon: Icon, items, tone = 'cyan', emptyLabel }) {
  const pillClass =
    tone === 'violet'
      ? 'border-[#8157F5]/35 bg-[#8157F5]/14 text-[#D6C7FF]'
      : tone === 'success'
        ? 'border-[#22C55E]/30 bg-[#22C55E]/12 text-[#22C55E]'
        : 'border-[#32C5F4]/30 bg-[#32C5F4]/12 text-[#32C5F4]'

  return (
    <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
      <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
        <Icon className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
        <span>{title}</span>
      </p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {items.length > 0 ? (
          items.map((item) => (
            <span
              key={item}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${pillClass}`}
            >
              {item}
            </span>
          ))
        ) : (
          <span className="text-xs text-[#9BA7C0]">
            {emptyLabel || 'None explicitly detected'}
          </span>
        )}
      </div>
    </div>
  )
}

export function ResumeAnalyzerPage() {
  const navigate = useNavigate()
  const inputRef = useRef(null)

  const [analysis, setAnalysis] = useState(() => loadResumeAnalysisSession())
  const [targetRole, setTargetRole] = useState('MERN Stack Developer')
  const [savedJd, setSavedJd] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState(null)

  async function processFile(file) {
    if (!file) return
    const clientCheck = validateResumeFile(file)
    if (!clientCheck.valid) {
      setError(clientCheck.error)
      return
    }

    setError(null)
    setUploading(true)
    setUploadProgress(15)

    const res = await analyzeResumeFile(file, {
      targetRole,
      onProgress: (pct) => setUploadProgress(pct),
    })

    setUploading(false)

    if (!res.ok) {
      setUploadProgress(0)
      setError(res.error?.message || 'Unable to analyze resume.')
      return
    }

    setAnalysis(res.data)
    saveResumeAnalysisSession(res.data)
  }

  async function handleClearResume() {
    const id = analysis?.analysisId
    setAnalysis(null)
    setUploadProgress(0)
    setError(null)
    saveResumeAnalysisSession(null)
    await clearServerResumeAnalysis(id)
  }

  function handleUseInInterview() {
    const draft = loadDraftConfig()
    saveDraftConfig({
      ...draft,
      ...(targetRole.trim()
        ? { selectedRolePreset: 'Custom Role', customRole: targetRole.trim() }
        : {}),
      ...(savedJd ? { jobDescription: savedJd } : {}),
      ...(analysis?.fileMetadata
        ? {
            resume: {
              fileName: analysis.fileMetadata.fileName,
              fileSizeBytes: analysis.fileMetadata.fileSizeBytes,
              mimeType: '',
            },
          }
        : {}),
    })
    navigate('/interview/setup')
  }

  const facts = analysis?.extractedFacts
  const aiSug = analysis?.aiSuggestions

  return (
    <div className="space-y-6">
      {/* Upload & Controls Card */}
      <GlassCard className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F6FF]/8 pb-5">
          <SectionHeader
            title="Resume Analyzer & Tailoring Studio"
            subtitle="Secure PDF/DOCX extraction, completeness insights, job description matching, and personalized question generation"
            badge={<StatusBadge variant="active" label="PDF & DOCX Ready" />}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            {analysis && (
              <>
                <SecondaryButton onClick={handleClearResume}>
                  <Trash2 className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
                  <span>Delete / Clear Resume</span>
                </SecondaryButton>
                <PrimaryButton onClick={handleUseInInterview}>
                  <span>Start Interview with Resume</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </PrimaryButton>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label
              htmlFor="resume-target-role"
              className="block text-xs font-semibold text-[#F4F6FF]"
            >
              Target Job Role (Optional)
            </label>
            <input
              id="resume-target-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., MERN Stack Developer"
              className="mt-1.5 w-full rounded-xl border border-[#F4F6FF]/12 bg-[#10182B] px-3.5 py-2.5 text-sm text-[#F4F6FF] focus:border-[#32C5F4] focus:outline-none"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-[#9BA7C0]">
              Uploaded resumes are processed in memory and never stored
              permanently on disk.
            </p>
          </div>

          <div className="lg:col-span-8">
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => {
                processFile(e.target.files?.[0])
                e.target.value = ''
              }}
              className="sr-only"
              aria-label="Upload resume PDF or DOCX"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  inputRef.current?.click()
                }
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={(e) => {
                e.preventDefault()
                setIsDragging(false)
              }}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragging(false)
                processFile(e.dataTransfer.files?.[0])
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition ${
                isDragging
                  ? 'border-[#32C5F4] bg-[#32C5F4]/10'
                  : 'border-[#F4F6FF]/14 bg-[#10182B]/75 hover:border-[#8157F5]/60'
              }`}
            >
              {uploading ? (
                <>
                  <Loader2
                    className="h-8 w-8 animate-spin text-[#32C5F4]"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-[#F4F6FF]">
                    Validating & extracting resume contents...
                  </p>
                  <div className="mt-3 h-2 w-full max-w-xs overflow-hidden rounded-full bg-[#0B1020]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${uploadProgress}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#8157F5] to-[#32C5F4]"
                    />
                  </div>
                </>
              ) : (
                <>
                  <UploadCloud
                    className="h-8 w-8 text-[#32C5F4]"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-[#F4F6FF]">
                    {analysis
                      ? `Loaded: ${analysis.fileMetadata.fileName} (${formatFileSize(analysis.fileMetadata.fileSizeBytes)}) — Click or drop to replace`
                      : 'Drop your PDF or DOCX resume here, or click to upload'}
                  </p>
                  <p className="mt-1 text-xs text-[#9BA7C0]">
                    Max 5 MB · Validates file signature, encryption, and
                    readable text
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-4 py-3 text-xs text-[#EF4444]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
      </GlassCard>

      {/* Resume Analysis Dashboard */}
      {analysis && facts && (
        <>
          <GlassCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F4F6FF]/8 pb-4">
              <SectionHeader
                title="Extracted Resume Facts"
                subtitle={analysis.factDisclaimer}
                badge={
                  <StatusBadge
                    variant="success"
                    label={`Completeness: ${facts.completeness.score}%`}
                  />
                }
              />
              <span className="font-mono text-xs text-[#9BA7C0]">
                {analysis.fileMetadata.fileType} ·{' '}
                {analysis.fileMetadata.characterCount.toLocaleString()} chars
              </span>
            </div>

            {/* Completeness Progress Bar */}
            <div className="mt-4 rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F4F6FF]">
                  Resume Structural Completeness
                </span>
                <span className="font-mono font-bold text-[#32C5F4]">
                  {facts.completeness.score} / 100
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#0B1020]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${facts.completeness.score}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded-full bg-gradient-to-r from-[#8157F5] to-[#22C55E]"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                {facts.completeness.sectionsPresent.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-0.5 text-[#22C55E]"
                  >
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    {s}
                  </span>
                ))}
                {facts.completeness.sectionsMissing.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2.5 py-0.5 text-[#F59E0B]"
                  >
                    Missing: {s}
                  </span>
                ))}
              </div>
            </div>

            {/* Categorized Skill Tags */}
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <TagGroup
                title="Programming Languages"
                icon={Code2}
                items={facts.programmingLanguages}
                tone="cyan"
              />
              <TagGroup
                title="Frameworks & Libraries"
                icon={Layers}
                items={facts.frameworks}
                tone="violet"
              />
              <TagGroup
                title="Tools & Technologies"
                icon={Cpu}
                items={facts.toolsAndTechnologies}
                tone="cyan"
              />
              <TagGroup
                title="Soft Skills"
                icon={Sparkles}
                items={facts.softSkills}
                tone="success"
              />
            </div>

            {/* Projects, Experience, Education, Certifications, Achievements */}
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
                  <FolderGit2 className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
                  <span>Detected Projects ({facts.projects.length})</span>
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
                  {facts.projects.length > 0 ? (
                    facts.projects.map((p, idx) => <li key={idx}>• {p}</li>)
                  ) : (
                    <li>No dedicated Projects section detected.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
                  <Briefcase className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                  <span>
                    Work Experience ({facts.workExperience.length})
                  </span>
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
                  {facts.workExperience.length > 0 ? (
                    facts.workExperience.map((w, idx) => <li key={idx}>• {w}</li>)
                  ) : (
                    <li>No work experience lines detected.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
                  <GraduationCap className="h-4 w-4 text-[#32C5F4]" aria-hidden="true" />
                  <span>Education & Certifications</span>
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
                  {[...facts.education, ...facts.certifications].length > 0 ? (
                    [...facts.education, ...facts.certifications].map(
                      (item, idx) => <li key={idx}>• {item}</li>
                    )
                  ) : (
                    <li>No education or certification lines detected.</li>
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B]/85 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F6FF]">
                  <Award className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                  <span>Explicit Achievements</span>
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#9BA7C0]">
                  {facts.keyAchievements.length > 0 ? (
                    facts.keyAchievements.map((a, idx) => <li key={idx}>• {a}</li>)
                  ) : (
                    <li>No quantified achievement bullets detected.</li>
                  )}
                </ul>
              </div>
            </div>
          </GlassCard>

          {/* AI-Generated Suggestions (Explicitly separated from Extracted Facts) */}
          <GlassCard className="p-6">
            <SectionHeader
              title="AI Suggestions & Role Suitability Insights"
              subtitle="Advisory AI recommendations — clearly separated from extracted document facts"
              badge={
                <StatusBadge
                  variant={aiSug?.available ? 'isolated' : 'warning'}
                  label={
                    aiSug?.available
                      ? `AI Advisory · ${aiSug.provider}`
                      : 'AI Suggestions Unavailable'
                  }
                />
              }
              className="mb-4"
            />

            {!aiSug?.available ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-4 text-xs text-[#9BA7C0]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[#F59E0B]">
                    AI Provider Not Configured
                  </p>
                  <p className="mt-1">{aiSug?.message}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
                    <p className="text-xs font-semibold text-[#22C55E]">
                      Strengths
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#F4F6FF]">
                      {aiSug.strengths.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
                    <p className="text-xs font-semibold text-[#F59E0B]">
                      Missing Information
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#F4F6FF]">
                      {aiSug.missingInformation.map((m, i) => (
                        <li key={i}>• {m}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#F4F6FF]/8 bg-[#10182B] p-4">
                    <p className="text-xs font-semibold text-[#32C5F4]">
                      Suggested Improvements
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#F4F6FF]">
                      {aiSug.suggestedImprovements.map((imp, i) => (
                        <li key={i}>• {imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {aiSug.roleSuitabilityInsights && (
                  <div className="rounded-xl border border-[#8157F5]/30 bg-[#10182B] p-4">
                    <p className="flex items-center gap-2 text-xs font-semibold text-[#D6C7FF]">
                      <Bot className="h-4 w-4 text-[#8157F5]" aria-hidden="true" />
                      <span>Role Suitability Insights (Advisory Only)</span>
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9BA7C0]">
                      {aiSug.roleSuitabilityInsights}
                    </p>
                  </div>
                )}
              </div>
            )}
          </GlassCard>

          {/* Job Description Matching */}
          <JobMatchPanel
            analysis={analysis}
            targetRole={targetRole}
            onJobDescriptionSaved={setSavedJd}
          />

          {/* Personalized Question Preview */}
          <PersonalizedQuestionPreviewCard
            analysis={analysis}
            targetRole={targetRole}
            jobDescription={savedJd}
          />
        </>
      )}

      {!analysis && !uploading && (
        <GlassCard className="p-6 text-center">
          <FileText
            className="mx-auto h-8 w-8 text-[#8157F5]"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-sm font-semibold text-[#F4F6FF]">
            Upload a PDF or DOCX resume to unlock extraction, JD matching, and
            tailored questions
          </h3>
          <p className="mt-1 text-xs text-[#9BA7C0]">
            All extracted facts come directly from your document without
            inventing experience.
          </p>
        </GlassCard>
      )}
    </div>
  )
}
