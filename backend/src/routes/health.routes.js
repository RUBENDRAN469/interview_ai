import { Router } from 'express'
import {
  getAiHealth,
  getDatabaseHealth,
  getHealth,
} from '../controllers/health.controller.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { healthQuerySchema } from '../validators/health.validator.js'

const healthRouter = Router()

healthRouter.get('/', validateRequest(healthQuerySchema, 'query'), getHealth)
healthRouter.get('/database', getDatabaseHealth)
healthRouter.get('/ai', getAiHealth)

export default healthRouter
