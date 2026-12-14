import { ZodError } from 'zod'
import { env } from '../config/env.js'

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500
  let code = err.code || 'INTERNAL_SERVER_ERROR'
  let message = err.message || 'An unexpected error occurred'
  let details = err.details || null

  if (err instanceof ZodError) {
    statusCode = 400
    code = 'VALIDATION_ERROR'
    message = 'Request validation failed'
    details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }))
  } else if (err?.type === 'entity.too.large') {
    statusCode = 413
    code = 'PAYLOAD_TOO_LARGE'
    message = 'Request payload exceeds the allowed size limit.'
  } else if (err?.type === 'entity.parse.failed') {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'Malformed JSON in request body.'
  } else if (err.name === 'CastError') {
    statusCode = 400
    code = 'INVALID_IDENTIFIER'
    message = `Invalid value for ${err.path}`
  } else if (err.name === 'ValidationError') {
    statusCode = 400
    code = 'DATABASE_VALIDATION_ERROR'
    message = err.message
  }

  if (env.isProduction && statusCode >= 500 && !err.statusCode) {
    message = 'An unexpected internal error occurred.'
    details = null
  }

  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
      ...(env.isProduction ? {} : { path: req.originalUrl }),
    },
    timestamp: new Date().toISOString(),
  }

  if (!env.isProduction && statusCode >= 500) {
    payload.error.stack = err.stack
  }

  res.status(statusCode).json(payload)
}
