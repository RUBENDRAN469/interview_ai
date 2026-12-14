import { matchResumeToJobDescription } from '../services/jobMatcher.service.js'
import {
  analyzeResumeDocument,
  deleteStoredResumeAnalysis,
  getStoredResumeAnalysis,
} from '../services/resumeAnalyzer.service.js'
import { extractResumeTextFromFile } from '../services/resumeParser.service.js'
import { ApiError } from '../utils/ApiError.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const analyzeResume = asyncHandler(async (req, res) => {
  const targetRole = req.validated?.body?.targetRole || ''
  const parsedFile = await extractResumeTextFromFile(req.file)
  const analysis = await analyzeResumeDocument(parsedFile, { targetRole })

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Resume analyzed successfully',
    data: analysis,
  })
})

export function deleteResume(req, res) {
  const { analysisId } = req.validated.params
  const removed = deleteStoredResumeAnalysis(analysisId)

  return sendSuccess(res, {
    statusCode: 200,
    message: removed
      ? 'Temporary resume analysis cleared from memory.'
      : 'Resume analysis already cleared or expired.',
    data: { analysisId, cleared: removed },
  })
}

export const matchJob = asyncHandler(async (req, res) => {
  const { analysisId, targetRole, jobDescription, resumeFacts, resumeText } =
    req.validated.body

  const stored = analysisId ? getStoredResumeAnalysis(analysisId) : null
  const effectiveFacts = stored?.extractedFacts || resumeFacts
  const effectiveText = stored?.rawTextExcerpt || resumeText || ''

  if (!effectiveFacts && !effectiveText) {
    throw new ApiError(
      400,
      'Provide a valid resume analysis ID or extracted resume skills to match against the job description.',
      'RESUME_CONTEXT_REQUIRED'
    )
  }

  const result = await matchResumeToJobDescription({
    resumeFacts: effectiveFacts,
    resumeText: effectiveText,
    jobDescription,
    targetRole,
  })

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Job description matching completed',
    data: result,
  })
})
