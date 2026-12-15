import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { corsOptions } from './config/cors.js'
import { connectDatabase } from './config/database.js'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFoundHandler } from './middleware/notFound.js'
import { apiRateLimiter } from './middleware/rateLimiter.js'
import { requestLogger } from './middleware/requestLogger.js'
import apiRouter from './routes/index.js'
import { hydrateSessionsFromDatabase } from './services/interviewSession.service.js'
import { hydrateVoiceSessionsFromDatabase } from './services/voiceAnalysis.service.js'

let serverlessBootstrapPromise = null

async function ensureServerlessDatabaseReady() {
  if (env.nodeEnv === 'test' || !env.mongodb.isConfigured) {
    return
  }
  if (mongoose.connection.readyState === 1) {
    return
  }
  if (!serverlessBootstrapPromise) {
    serverlessBootstrapPromise = (async () => {
      const dbStatus = await connectDatabase()
      if (dbStatus.connected) {
        await Promise.all([
          hydrateSessionsFromDatabase(),
          hydrateVoiceSessionsFromDatabase(),
        ])
      }
    })().catch((err) => {
      serverlessBootstrapPromise = null
      console.error(`[Database] Serverless bootstrap error: ${err.message}`)
    })
  }
  await serverlessBootstrapPromise
}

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
  app.use('/api', async (_req, _res, next) => {
    await ensureServerlessDatabaseReady()
    next()
  })

  app.use('/api', apiRateLimiter, apiRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

export default createApp()
