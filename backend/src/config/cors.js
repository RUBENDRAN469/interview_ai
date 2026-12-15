import { ApiError } from '../utils/ApiError.js'
import { env } from './env.js'

function getVercelSystemOrigins() {
  if (!process.env.VERCEL) return []
  return [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .filter(Boolean)
    .map((host) =>
      host.startsWith('http://') || host.startsWith('https://')
        ? host.replace(/\/+$/, '')
        : `https://${host.replace(/\/+$/, '')}`
    )
}

function isAllowedOrigin(origin) {
  if (env.corsOrigins.includes(origin)) {
    return true
  }

  if (getVercelSystemOrigins().includes(origin)) {
    return true
  }

  // In non-production mode, treat localhost and 127.0.0.1 on the same port as equivalent
  if (!env.isProduction) {
    const swapped = origin.includes('127.0.0.1')
      ? origin.replace('127.0.0.1', 'localhost')
      : origin.includes('localhost')
        ? origin.replace('localhost', '127.0.0.1')
        : null
    if (swapped && env.corsOrigins.includes(swapped)) {
      return true
    }
  }

  return false
}

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl, server health checks) with no Origin header
    if (!origin) {
      return callback(null, true)
    }
    if (isAllowedOrigin(origin)) {
      return callback(null, true)
    }
    return callback(
      new ApiError(
        403,
        `Origin ${origin} is not allowed by CORS policy.`,
        'CORS_ORIGIN_DENIED'
      )
    )
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-session-token'],
  credentials: true,
}
