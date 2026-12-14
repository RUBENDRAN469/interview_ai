import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'
import { rateLimitConfig } from '../config/rateLimit.js'

export const apiRateLimiter = rateLimit(rateLimitConfig)

export const evaluationRateLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: 25,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'EVALUATION_RATE_LIMIT_EXCEEDED',
      message: 'Too many AI evaluation requests. Please wait before evaluating again.',
    },
  },
})
