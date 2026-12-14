import {
  createVoiceAnalysisSession,
  getVoiceAnalysisOverview as readOverview,
  getVoiceAnalysisSessionById,
  listVoiceAnalysisSessions,
  saveVoiceAnalysisResults,
} from '../services/voiceAnalysis.service.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export function createVoiceSession(req, res) {
  const session = createVoiceAnalysisSession(req.validated.body)
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Voice analysis session created',
    data: session,
  })
}

export const submitVoiceResults = asyncHandler(async (req, res) => {
  const { sessionId } = req.validated.params
  const session = await saveVoiceAnalysisResults(
    sessionId,
    req.validated.body
  )

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Voice analysis results saved',
    data: session,
  })
})

export function getVoiceSessions(req, res) {
  const { page = 1, limit = 20 } = req.validated?.query || {}
  const result = listVoiceAnalysisSessions({ page, limit })
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Voice analysis sessions retrieved',
    data: {
      rawAudioStored: false,
      sessions: result.items,
      pagination: result.pagination,
    },
  })
}

export function getVoiceSessionDetail(req, res) {
  const { sessionId } = req.validated.params
  const session = getVoiceAnalysisSessionById(sessionId)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Voice analysis report retrieved',
    data: session,
  })
}

export function getVoiceOverview(_req, res) {
  const overview = readOverview()
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Voice analysis overview retrieved',
    data: overview,
  })
}
