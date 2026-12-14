import { apiClient } from './apiClient'

async function timedRequest(path) {
  const start = performance.now()
  try {
    const response = await apiClient.get(path, {
      skipRetry: true,
      validateStatus: (status) => status >= 200 && status < 600,
    })
    const latencyMs = Math.round(performance.now() - start)
    return {
      ok: response.status >= 200 && response.status < 300,
      statusCode: response.status,
      latencyMs,
      data: response.data,
      error: null,
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start)
    return {
      ok: false,
      statusCode: err.response?.status ?? 0,
      latencyMs,
      data: err.response?.data ?? null,
      error: err.message || 'Backend unreachable',
    }
  }
}

export async function fetchSystemSnapshot() {
  const [apiInfo, apiHealth, dbHealth, aiHealth] = await Promise.all([
    timedRequest('/api'),
    timedRequest('/api/health'),
    timedRequest('/api/health/database'),
    timedRequest('/api/health/ai'),
  ])

  return {
    checkedAt: new Date().toISOString(),
    apiInfo,
    apiHealth,
    dbHealth,
    aiHealth,
  }
}
