import { env } from '../config/env.js'

export function requestLogger(req, res, next) {
  if (env.nodeEnv === 'test') {
    return next()
  }

  const startedAt = process.hrtime.bigint()

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6
    const cleanPath = req.originalUrl.split('?')[0]
    console.log(
      `[HTTP] ${req.method} ${cleanPath} ${res.statusCode} ${durationMs.toFixed(1)}ms`
    )
  })

  return next()
}
