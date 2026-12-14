import { Router } from 'express'
import {
  createVoiceSession,
  getVoiceOverview,
  getVoiceSessionDetail,
  getVoiceSessions,
  submitVoiceResults,
} from '../controllers/voiceAnalysis.controller.js'
import { evaluationRateLimiter } from '../middleware/rateLimiter.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { paginationQuerySchema } from '../validators/analytics.validator.js'
import {
  createVoiceSessionSchema,
  submitVoiceResultsSchema,
  voiceSessionIdParamSchema,
} from '../validators/voiceAnalysis.validator.js'

const voiceAnalysisRouter = Router()

voiceAnalysisRouter.get('/overview', getVoiceOverview)
voiceAnalysisRouter.get(
  '/sessions',
  validateRequest(paginationQuerySchema, 'query'),
  getVoiceSessions
)

voiceAnalysisRouter.post(
  '/sessions',
  evaluationRateLimiter,
  validateRequest(createVoiceSessionSchema, 'body'),
  createVoiceSession
)

voiceAnalysisRouter.post(
  '/sessions/:sessionId/results',
  evaluationRateLimiter,
  validateRequest(voiceSessionIdParamSchema, 'params'),
  validateRequest(submitVoiceResultsSchema, 'body'),
  submitVoiceResults
)

voiceAnalysisRouter.get(
  '/sessions/:sessionId',
  validateRequest(voiceSessionIdParamSchema, 'params'),
  getVoiceSessionDetail
)

export default voiceAnalysisRouter
