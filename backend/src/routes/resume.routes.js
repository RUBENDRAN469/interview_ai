import { Router } from 'express'
import {
  analyzeResume,
  deleteResume,
  matchJob,
} from '../controllers/resume.controller.js'
import { evaluationRateLimiter } from '../middleware/rateLimiter.js'
import { uploadResumeMiddleware } from '../middleware/uploadResume.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  analysisIdParamSchema,
  analyzeResumeBodySchema,
  matchJobBodySchema,
} from '../validators/resume.validator.js'

const resumeRouter = Router()

resumeRouter.post(
  '/analyze',
  evaluationRateLimiter,
  uploadResumeMiddleware,
  validateRequest(analyzeResumeBodySchema, 'body'),
  analyzeResume
)

resumeRouter.delete(
  '/:analysisId',
  validateRequest(analysisIdParamSchema, 'params'),
  deleteResume
)

resumeRouter.post(
  '/match-job',
  evaluationRateLimiter,
  validateRequest(matchJobBodySchema, 'body'),
  matchJob
)

export default resumeRouter
