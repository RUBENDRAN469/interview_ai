import {
  buildAnswerPlan,
  explainTechnicalConcept,
  generateCopilotChat,
  getPersonalizedRecommendations,
} from '../services/copilot.service.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const postCopilotChat = asyncHandler(async (req, res) => {
  const result = await generateCopilotChat(req.validated.body)
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Copilot coaching response generated',
    data: result,
  })
})

export const postCopilotExplain = asyncHandler(async (req, res) => {
  const result = await explainTechnicalConcept(req.validated.body)
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Technical concept explanation generated',
    data: result,
  })
})

export const postCopilotAnswerPlan = asyncHandler(async (req, res) => {
  const result = await buildAnswerPlan(req.validated.body)
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Structured answer plan generated',
    data: result,
  })
})

export const getCopilotRecommendations = asyncHandler(async (req, res) => {
  const result = await getPersonalizedRecommendations(req.validated.query)
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Personalized learning recommendations retrieved',
    data: result,
  })
})
