import { API_BASE_URL, apiClient } from './apiClient'
import { formatApiErrorMessage } from './apiError'

function parseError(err, fallback) {
  return formatApiErrorMessage(err, fallback, API_BASE_URL)
}

export async function createVoiceSession(payload) {
  try {
    const response = await apiClient.post('/api/voice-analysis/sessions', payload)
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseError(err, 'Failed to create voice session.'),
    }
  }
}

export async function submitVoiceSessionResults(sessionId, payload) {
  try {
    const response = await apiClient.post(
      `/api/voice-analysis/sessions/${encodeURIComponent(sessionId)}/results`,
      payload
    )
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseError(err, 'Failed to save voice analysis results.'),
    }
  }
}

export async function fetchVoiceSessions() {
  try {
    const response = await apiClient.get('/api/voice-analysis/sessions')
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseError(err, 'Failed to fetch voice practice history.'),
    }
  }
}

export async function fetchVoiceSessionDetail(sessionId) {
  try {
    const response = await apiClient.get(
      `/api/voice-analysis/sessions/${encodeURIComponent(sessionId)}`
    )
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseError(err, 'Failed to load voice analysis report.'),
    }
  }
}

export async function fetchVoiceOverview() {
  try {
    const response = await apiClient.get('/api/voice-analysis/overview')
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseError(err, 'Failed to load voice overview.'),
    }
  }
}
