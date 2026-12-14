import { API_BASE_URL, apiClient } from './apiClient'
import { formatApiErrorMessage } from './apiError'

function extractApiError(err, fallback) {
  return formatApiErrorMessage(err, fallback, API_BASE_URL)
}

export async function submitInterviewConfiguration(payload) {
  try {
    const response = await apiClient.post('/api/interviews/configure', payload)
    return {
      ok: true,
      data: response.data?.data,
      message: response.data?.message || 'Configuration validated.',
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      message: null,
      error: extractApiError(err, 'Failed to validate interview configuration.'),
    }
  }
}

export async function submitInterviewAnswer(interviewId, payload) {
  try {
    const response = await apiClient.post(
      `/api/interviews/${encodeURIComponent(interviewId)}/answers`,
      payload
    )
    return {
      ok: true,
      data: response.data?.data,
      message: response.data?.message || 'Answer submitted.',
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      message: null,
      error: extractApiError(err, 'Failed to submit interview answer.'),
    }
  }
}

export async function fetchInterviewProgress(interviewId, totalQuestions) {
  try {
    const response = await apiClient.get(
      `/api/interviews/${encodeURIComponent(interviewId)}/progress`,
      {
        params: totalQuestions ? { totalQuestions } : undefined,
      }
    )
    return {
      ok: true,
      data: response.data?.data,
      error: null,
    }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: extractApiError(err, 'Failed to load interview progress.'),
    }
  }
}
