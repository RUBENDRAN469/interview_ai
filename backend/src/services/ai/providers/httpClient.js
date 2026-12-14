import { ApiError } from '../../../utils/ApiError.js'

export async function fetchJsonWithTimeout({
  url,
  method = 'POST',
  headers = {},
  body,
  timeoutMs = 15000,
  providerName = 'AI',
}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })

    if (response.status === 429) {
      throw new ApiError(
        429,
        `${providerName} provider rate limit exceeded. Please wait and try again.`,
        'AI_PROVIDER_RATE_LIMITED'
      )
    }

    if (response.status === 401 || response.status === 403) {
      throw new ApiError(
        502,
        `${providerName} provider authentication failed. Check server-side AI_API_KEY configuration.`,
        'AI_PROVIDER_AUTH_FAILED'
      )
    }

    const rawText = await response.text()
    let data = null
    try {
      data = rawText ? JSON.parse(rawText) : null
    } catch {
      data = null
    }

    if (!response.ok) {
      throw new ApiError(
        502,
        `${providerName} provider returned HTTP ${response.status}.`,
        'AI_PROVIDER_ERROR'
      )
    }

    if (!data) {
      throw new ApiError(
        502,
        `${providerName} provider returned an empty or non-JSON response.`,
        'AI_MALFORMED_RESPONSE'
      )
    }

    return data
  } catch (err) {
    if (err instanceof ApiError) {
      throw err
    }
    if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
      throw new ApiError(
        504,
        `${providerName} provider request timed out after ${timeoutMs}ms.`,
        'AI_PROVIDER_TIMEOUT'
      )
    }
    throw new ApiError(
      502,
      `${providerName} provider network request failed.`,
      'AI_PROVIDER_ERROR'
    )
  } finally {
    clearTimeout(timer)
  }
}
