import {
  getAnalyticsOverview as readOverview,
  getAnalyticsPerformance as readPerformance,
  getPersonalizedImprovementPlan as readImprovementPlan,
} from '../services/analytics.service.js'
import { setImprovementActivityStatus } from '../services/interviewSession.service.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export function getAnalyticsOverview(req, res) {
  const filters = req.validated?.query || {}
  const data = readOverview(filters)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Analytics overview retrieved',
    data,
  })
}

export function getAnalyticsPerformance(req, res) {
  const filters = req.validated?.query || {}
  const data = readPerformance(filters)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Analytics performance breakdown retrieved',
    data,
  })
}

export const getImprovementPlan = asyncHandler(async (req, res) => {
  const filters = req.validated?.query || {}
  const plan = await readImprovementPlan(filters)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Improvement plan retrieved',
    data: plan,
  })
})

export const updateActivityProgress = asyncHandler(async (req, res) => {
  const { activityId } = req.validated.params
  const { completed } = req.validated.body
  const completedIds = setImprovementActivityStatus(activityId, completed)
  const plan = await readImprovementPlan({})

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Practice activity status updated',
    data: {
      activityId,
      completed,
      completedActivityIds: completedIds,
      plan,
    },
  })
})
