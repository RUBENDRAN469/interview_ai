import { getApiMetadata } from '../services/health.service.js'
import { sendSuccess } from '../utils/ApiResponse.js'

export function getApiIndex(_req, res) {
  const metadata = getApiMetadata()
  return sendSuccess(res, {
    statusCode: 200,
    message: 'InterviewIQ AI API is operational',
    data: metadata,
  })
}
