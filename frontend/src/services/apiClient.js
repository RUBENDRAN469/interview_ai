import axios from 'axios'
import { getSessionTokenForInterview } from '../features/interviewSetup/storage.js'

const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL?.replace(/\/+$/, '') ||
  (import.meta.env?.PROD ? '' : 'http://localhost:5000')

const NON_SESSION_SEGMENTS = new Set([
  'configure',
  'sessions',
  'generate-questions',
])

export function extractInterviewIdFromUrl(url = '') {
  const match = String(url).match(/\/api\/interviews\/([^/?#]+)/)
  const candidate = match?.[1] ? decodeURIComponent(match[1]) : null
  if (!candidate || NON_SESSION_SEGMENTS.has(candidate)) {
    return null
  }
  return candidate
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const interviewId = extractInterviewIdFromUrl(config.url)
  if (interviewId) {
    const token = getSessionTokenForInterview(interviewId)
    if (token) {
      config.headers['x-session-token'] = token
    }
  }
  return config
})

// Retry ONLY idempotent GET requests once on transient network/gateway errors
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config
    if (!config || config._retriedOnce) {
      return Promise.reject(error)
    }

    const method = (config.method || 'get').toLowerCase()
    const status = error?.response?.status ?? 0
    const isTransient =
      error?.code === 'ERR_NETWORK' ||
      error?.code === 'ECONNABORTED' ||
      status === 502 ||
      status === 504

    if (method === 'get' && isTransient && !config.skipRetry) {
      config._retriedOnce = true
      await new Promise((resolve) => setTimeout(resolve, 250))
      return apiClient.request(config)
    }

    return Promise.reject(error)
  }
)

export { API_BASE_URL }
