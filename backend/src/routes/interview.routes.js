import { Router } from 'express'
import {
  configureInterview,
  downloadInterviewReportPdf,
  evaluateAnswer,
  generateQuestions,
  getInterviewEvaluationDetail,
  getInterviewProgress,
  getInterviewReport,
  getInterviewSessions,
  listInterviewEvaluations,
  requestFollowUp,
  submitInterviewAnswer,
} from '../controllers/interview.controller.js'
import { evaluationRateLimiter } from '../middleware/rateLimiter.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { paginationQuerySchema } from '../validators/analytics.validator.js'
import {
  evaluateAnswerBodySchema,
  evaluateAnswerParamsSchema,
  evaluationDetailParamsSchema,
  followUpBodySchema,
  generateQuestionsBodySchema,
  interviewIdParamSchema,
  progressQuerySchema,
  submitAnswerSchema,
} from '../validators/answer.validator.js'
import { configureInterviewSchema } from '../validators/interview.validator.js'

const interviewRouter = Router()

interviewRouter.get(
  '/sessions',
  validateRequest(paginationQuerySchema, 'query'),
  getInterviewSessions
)

interviewRouter.post(
  '/configure',
  validateRequest(configureInterviewSchema, 'body'),
  configureInterview
)

interviewRouter.post(
  '/generate-questions',
  evaluationRateLimiter,
  validateRequest(generateQuestionsBodySchema, 'body'),
  generateQuestions
)

interviewRouter.post(
  '/:interviewId/follow-up',
  evaluationRateLimiter,
  validateRequest(interviewIdParamSchema, 'params'),
  validateRequest(followUpBodySchema, 'body'),
  requestFollowUp
)

interviewRouter.post(
  '/:interviewId/answers',
  validateRequest(interviewIdParamSchema, 'params'),
  validateRequest(submitAnswerSchema, 'body'),
  submitInterviewAnswer
)

interviewRouter.get(
  '/:interviewId/progress',
  validateRequest(interviewIdParamSchema, 'params'),
  validateRequest(progressQuerySchema, 'query'),
  getInterviewProgress
)

interviewRouter.post(
  '/:interviewId/answers/:answerId/evaluate',
  evaluationRateLimiter,
  validateRequest(evaluateAnswerParamsSchema, 'params'),
  validateRequest(evaluateAnswerBodySchema, 'body'),
  evaluateAnswer
)

interviewRouter.get(
  '/:interviewId/evaluations',
  validateRequest(interviewIdParamSchema, 'params'),
  listInterviewEvaluations
)

interviewRouter.get(
  '/:interviewId/evaluations/:evaluationId',
  validateRequest(evaluationDetailParamsSchema, 'params'),
  getInterviewEvaluationDetail
)

interviewRouter.get(
  '/:interviewId/report',
  validateRequest(interviewIdParamSchema, 'params'),
  getInterviewReport
)

interviewRouter.get(
  '/:interviewId/report/pdf',
  validateRequest(interviewIdParamSchema, 'params'),
  downloadInterviewReportPdf
)

export default interviewRouter
