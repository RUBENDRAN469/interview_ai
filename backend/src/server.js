import { createApp } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/database.js'
import { env, getProductionConfigWarnings } from './config/env.js'
import { hydrateSessionsFromDatabase } from './services/interviewSession.service.js'
import { hydrateVoiceSessionsFromDatabase } from './services/voiceAnalysis.service.js'

async function startServer() {
  for (const warning of getProductionConfigWarnings()) {
    console.warn(`[ConfigWarning] ${warning}`)
  }

  const dbStatus = await connectDatabase()
  console.log(`[Database] ${dbStatus.message}`)

  if (dbStatus.connected) {
    const [interviewsLoaded, voiceLoaded] = await Promise.all([
      hydrateSessionsFromDatabase(),
      hydrateVoiceSessionsFromDatabase(),
    ])
    console.log(
      `[Database] Hydrated ${interviewsLoaded} interview(s) and ${voiceLoaded} voice session(s).`
    )
  }

  const app = createApp()
  const server = app.listen(env.port, () => {
    console.log(
      `[Server] InterviewIQ AI backend listening on http://localhost:${env.port} (${env.nodeEnv})`
    )
  })

  // Prevent reverse-proxy 502 errors behind Render/Railway/Cloudflare load balancers
  server.keepAliveTimeout = 65000
  server.headersTimeout = 66000

  let shuttingDown = false
  async function shutdown(signal) {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`)

    const forceTimer = setTimeout(() => {
      console.error('[Server] Forced exit after shutdown timeout.')
      process.exit(1)
    }, 8000)
    forceTimer.unref()

    server.close(async () => {
      await disconnectDatabase()
      console.log('[Server] HTTP server and database connections closed.')
      process.exit(0)
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

startServer().catch((error) => {
  console.error('[Server] Fatal startup error:', error)
  process.exit(1)
})
