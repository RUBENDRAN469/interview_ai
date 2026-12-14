import { API_BASE_URL, apiClient } from './apiClient'
import { extractApiErrorInfo } from './apiError'

function parseCopilotError(err, fallback) {
  return extractApiErrorInfo(err, fallback, API_BASE_URL)
}

export async function sendCopilotChat(payload) {
  try {
    const response = await apiClient.post('/api/copilot/chat', payload, {
      timeout: 25000,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseCopilotError(err, 'Failed to get AI Copilot response.'),
    }
  }
}

export async function requestTopicExplanation(payload) {
  try {
    const response = await apiClient.post('/api/copilot/explain', payload, {
      timeout: 25000,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseCopilotError(err, 'Failed to explain technical concept.'),
    }
  }
}

export async function requestAnswerPlan(payload) {
  try {
    const response = await apiClient.post('/api/copilot/answer-plan', payload, {
      timeout: 25000,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseCopilotError(err, 'Failed to build structured answer plan.'),
    }
  }
}

export async function fetchCopilotRecommendations(filters = {}) {
  try {
    const response = await apiClient.get('/api/copilot/recommendations', {
      params: filters,
    })
    return { ok: true, data: response.data?.data, error: null }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: parseCopilotError(
        err,
        'Failed to load personalized recommendations.'
      ),
    }
  }
}
