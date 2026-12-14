import {
  getAiHealth as readAiHealth,
  getDatabaseHealth as readDatabaseHealth,
  getSystemHealth,
} from '../services/health.service.js'
import { sendSuccess } from '../utils/ApiResponse.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export function getHealth(req, res) {
  const verbose = Boolean(req.validated?.query?.verbose)
  const health = getSystemHealth({ verbose })

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Service health check passed',
    data: health,
  })
}

export const getDatabaseHealth = asyncHandler(async (_req, res) => {
  const dbHealth = await readDatabaseHealth()

  if (!dbHealth.connected) {
    return res.status(503).json({
      success: false,
      message: 'Database is not connected',
      data: dbHealth,
      timestamp: new Date().toISOString(),
    })
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Database health check passed',
    data: dbHealth,
  })
})

export function getAiHealth(_req, res) {
  const aiHealth = readAiHealth()

  if (!aiHealth.configured) {
    return res.status(503).json({
      success: false,
      error: {
        code: 'AI_NOT_CONFIGURED',
        message: aiHealth.message,
      },
      data: aiHealth,
      timestamp: new Date().toISOString(),
    })
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'AI provider health check passed',
    data: aiHealth,
  })
}
