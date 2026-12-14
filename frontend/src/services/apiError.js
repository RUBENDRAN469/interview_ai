export function extractApiErrorInfo(
  err,
  fallback = 'Request failed. Please try again.',
  apiBaseUrl = ''
) {
  const apiError = err?.response?.data?.error
  const statusCode = err?.response?.status ?? 0
  const code = apiError?.code || err?.code || 'API_ERROR'

  const detailText = Array.isArray(apiError?.details)
    ? apiError.details.map((d) => d.message).filter(Boolean).join(' · ')
    : null

  if (detailText) {
    return { code, statusCode, message: detailText }
  }

  if (apiError?.message) {
    return { code, statusCode, message: apiError.message }
  }

  if (err?.code === 'ECONNABORTED' || statusCode === 504) {
    return {
      code: 'REQUEST_TIMEOUT',
      statusCode: statusCode || 504,
      message: 'The request timed out before the server responded. Please try again.',
    }
  }

  if (err?.code === 'ERR_NETWORK' || statusCode === 0) {
    const target = apiBaseUrl ? ` (${apiBaseUrl})` : ''
    return {
      code: 'NETWORK_ERROR',
      statusCode: 0,
      message: `Unable to reach the backend server${target}. Ensure the API server is running.`,
    }
  }

  if (statusCode === 429) {
    return {
      code: 'RATE_LIMIT_EXCEEDED',
      statusCode: 429,
      message: 'Too many requests sent in a short time. Please wait a moment and retry.',
    }
  }

  return {
    code,
    statusCode,
    message: err?.message || fallback,
  }
}

export function formatApiErrorMessage(err, fallback, apiBaseUrl = '') {
  return extractApiErrorInfo(err, fallback, apiBaseUrl).message
}
