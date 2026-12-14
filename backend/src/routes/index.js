import { Router } from 'express'
import { getApiIndex } from '../controllers/api.controller.js'
import analyticsRoutes from './analytics.routes.js'
import copilotRoutes from './copilot.routes.js'
import healthRoutes from './health.routes.js'
import interviewRoutes from './interview.routes.js'
import questionRoutes from './question.routes.js'
import resumeRoutes from './resume.routes.js'
import voiceAnalysisRoutes from './voiceAnalysis.routes.js'

const apiRouter = Router()

apiRouter.get('/', getApiIndex)
apiRouter.use('/health', healthRoutes)
apiRouter.use('/interviews', interviewRoutes)
apiRouter.use('/questions', questionRoutes)
apiRouter.use('/analytics', analyticsRoutes)
apiRouter.use('/copilot', copilotRoutes)
apiRouter.use('/resume', resumeRoutes)
apiRouter.use('/voice-analysis', voiceAnalysisRoutes)

export default apiRouter
