import { AlertCircle, FileText, RefreshCw, Trash2, UploadCloud } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  formatFileSize,
  validateResumeFile,
} from '../../features/interviewSetup/validation'
import { GlassCard } from '../ui/GlassCard'
import { SectionHeader } from '../ui/SectionHeader'
import { StatusBadge } from '../ui/StatusBadge'

export function ResumeUploadCard({ resume, onChangeResume }) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [fileError, setFileError] = useState(null)

  function handleFile(file) {
    if (!file) return
    const result = validateResumeFile(file)
    if (!result.valid) {
      setFileError(result.error)
      return
    }
    setFileError(null)
    onChangeResume(result.metadata)
  }

  function handleInputChange(e) {
    const file = e.target.files?.[0]
    handleFile(file)
    e.target.value = ''
  }

  function handleDrop(e) {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    handleFile(file)
  }

  function openPicker() {
    inputRef.current?.click()
  }

  return (
    <GlassCard as="section" className="p-5 sm:p-6" delay={0.16}>
      <SectionHeader
        title="5. Resume Attachment (Optional)"
        subtitle="Attach a PDF or DOCX up to 5 MB to validate your session setup"
        badge={
          <StatusBadge
            variant={resume ? 'success' : 'planned'}
            label={resume ? 'Attached' : 'Optional'}
          />
        }
      />

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload resume file"
      />

      {!resume ? (
        <div
          role="button"
          tabIndex={0}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              openPicker()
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
          onDrop={handleDrop}
          aria-label="Drag and drop your PDF or DOCX resume, or press Enter to browse"
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
            isDragging
              ? 'border-[#32C5F4] bg-[#32C5F4]/10'
              : 'border-[#F4F6FF]/14 bg-[#10182B]/75 hover:border-[#8157F5]/60 hover:bg-[#1B2540]/60'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8157F5]/16 text-[#32C5F4] ring-1 ring-[#8157F5]/30">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#F4F6FF]">
            Drop your resume here, or{' '}
            <span className="text-[#32C5F4] underline">browse files</span>
          </p>
          <p className="mt-1 text-xs text-[#9BA7C0]">
            Accepted formats: PDF, DOCX · Maximum size: 5 MB
          </p>
        </div>
      ) : (
        <div className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-[#22C55E]/30 bg-[#10182B]/85 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#22C5F4]">
              <FileText className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#F4F6FF]">
                {resume.fileName}
              </p>
              <p className="mt-0.5 text-xs text-[#9BA7C0]">
                {formatFileSize(resume.fileSizeBytes)} · Validated for session
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#F4F6FF]/12 bg-[#151D32] px-3 py-1.5 text-xs font-medium text-[#F4F6FF] transition hover:border-[#32C5F4]/50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#32C5F4]" aria-hidden="true" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFileError(null)
                onChangeResume(null)
              }}
              aria-label="Remove attached resume"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-1.5 text-xs font-medium text-[#EF4444] transition hover:bg-[#EF4444]/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {fileError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#EF4444]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{fileError}</span>
        </div>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-[#9BA7C0]">
        Files are validated client-side and processed in memory without
        permanent storage. For full skill extraction and JD matching, use the{' '}
        <Link to="/resume-analyzer" className="text-[#32C5F4] underline">
          Resume Analyzer
        </Link>
        .
      </p>
    </GlassCard>
  )
}
