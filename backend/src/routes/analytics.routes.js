import { Router } from 'express'
import {
  getAnalyticsOverview,
  getAnalyticsPerformance,
  getImprovementPlan,
  updateActivityProgress,
} from '../controllers/analytics.controller.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  activityIdParamSchema,
  analyticsFilterQuerySchema,
  toggleActivityBodySchema,
} from '../validators/analytics.validator.js'

const analyticsRouter = Router()

analyticsRouter.get(
  '/overview',
  validateRequest(analyticsFilterQuerySchema, 'query'),
  getAnalyticsOverview
)

analyticsRouter.get(
  '/performance',
  validateRequest(analyticsFilterQuerySchema, 'query'),
  getAnalyticsPerformance
)

analyticsRouter.get(
  '/improvement-plan',
  validateRequest(analyticsFilterQuerySchema, 'query'),
  getImprovementPlan
)

analyticsRouter.patch(
  '/improvement-plan/activities/:activityId',
  validateRequest(activityIdParamSchema, 'params'),
  validateRequest(toggleActivityBodySchema, 'body'),
  updateActivityProgress
)

export default analyticsRouter
