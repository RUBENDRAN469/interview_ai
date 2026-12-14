import { Router } from 'express'
import {
  getCopilotRecommendations,
  postCopilotAnswerPlan,
  postCopilotChat,
  postCopilotExplain,
} from '../controllers/copilot.controller.js'
import { evaluationRateLimiter } from '../middleware/rateLimiter.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  copilotAnswerPlanBodySchema,
  copilotChatBodySchema,
  copilotExplainBodySchema,
  copilotRecommendationsQuerySchema,
} from '../validators/copilot.validator.js'

const copilotRouter = Router()

copilotRouter.post(
  '/chat',
  evaluationRateLimiter,
  validateRequest(copilotChatBodySchema, 'body'),
  postCopilotChat
)

copilotRouter.post(
  '/explain',
  evaluationRateLimiter,
  validateRequest(copilotExplainBodySchema, 'body'),
  postCopilotExplain
)

copilotRouter.post(
  '/answer-plan',
  evaluationRateLimiter,
  validateRequest(copilotAnswerPlanBodySchema, 'body'),
  postCopilotAnswerPlan
)

copilotRouter.get(
  '/recommendations',
  validateRequest(copilotRecommendationsQuerySchema, 'query'),
  getCopilotRecommendations
)

export default copilotRouter
