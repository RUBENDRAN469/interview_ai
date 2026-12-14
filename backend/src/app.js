import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { corsOptions } from './config/cors.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'
import { apiRateLimiter } from './middleware/rateLimiter.js'
import { requestLogger } from './middleware/requestLogger.js'
import apiRouter from './routes/index.js'

export function createApp() {
  const app = express()

  app.set('trust proxy', 1)
  app.disable('x-powered-by')
  app.use(
    helmet({
      referrerPolicy: { policy: 'no-referrer' },
    })
  )
  app.use(cors(corsOptions))
  app.use(requestLogger)
  app.use(express.json({ limit: '100kb' }))
  app.use(express.urlencoded({ extended: true, limit: '100kb' }))

  app.use('/api', apiRateLimiter, apiRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

export default createApp()
